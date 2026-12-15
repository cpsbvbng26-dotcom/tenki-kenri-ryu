#!/usr/bin/env node
'use strict';
/* ブラウザでの検査。site/ を、site/vercel.json の見出しを付けて手元で配り、Chromium で全頁を開く。
 *
 *   node verification/check_browser.js            確かめる
 *   node verification/check_browser.js --break    site/ の写しを壊して、落ちることを確かめる
 *   node verification/check_browser.js --shots <出力先>   頁の写しを撮る（検査はしない）
 *
 * 見るもの：コンソールの誤りと CSP の違反が無いこと／幅 360・390・1280 の明暗で横にはみ出さないこと／
 * キーボードで最初に「本文へ」に着き、どのつなぎにも表の囲みにも目に見える枠が出ること／動きを減らす設定では斬り筋が動かないこと／
 * 印刷では頭の絵と帯を出さず、影を消し、はみ出さないこと／暴力を推奨しない旨が、どの頁の下の欄にも見えていること。 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
const VOW = { ja: '天機剣理流は、暴力を推奨するものではありません。', en: 'Tenki Kenri-ryū does not encourage violence.' };

function serve(dir) {
  const conf = JSON.parse(fs.readFileSync(path.join(dir, 'vercel.json'), 'utf8'));
  const headers = Object.fromEntries(conf.headers[0].headers.map((h) => [h.key, h.value]));
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dir, path.normalize(p));
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404, Object.assign({ 'Content-Type': TYPES['.html'] }, headers));
      return res.end(fs.readFileSync(path.join(dir, '404.html')));
    }
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }, headers));
    res.end(fs.readFileSync(f));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function pages(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort();
}

async function run(dir, opts = {}) {
  const server = await serve(dir);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const bad = [];
  let n = 0;
  const ok = (cond, what) => { n++; if (!cond) bad.push(what); };
  try {
    for (const f of pages(dir)) {
      const lang = /\.en\.html$/.test(f) ? 'en' : 'ja';
      for (const scheme of ['light', 'dark']) {
        for (const width of [360, 390, 1280]) {
          const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme, reducedMotion: 'reduce' });
          const page = await ctx.newPage();
          const errors = [];
          page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
          page.on('pageerror', (e) => errors.push(String(e)));
          await page.goto(base + f, { waitUntil: 'load' });
          ok(errors.length === 0, `${f} ${scheme} ${width}: コンソールの誤り／CSP の違反 ${errors.slice(0, 2).join(' | ')}`);
          const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          ok(over <= 0, `${f} ${scheme} ${width}: 横に ${over}px はみ出す`);
          if (width === 390) {
            const vow = await page.evaluate((t) => { const e = [...document.querySelectorAll('.vow-foot p')].find((p) => p.textContent === t); if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.9; }, VOW[lang]);
            ok(vow, `${f} ${scheme}: 下の欄に暴力を推奨しない旨が見えていない`);
          }
          if (width === 1280 && scheme === 'light') {
            await page.keyboard.press('Tab');
            const first = await page.evaluate(() => document.activeElement && document.activeElement.className);
            ok(first === 'skip', `${f}: 最初の Tab が「本文へ」に着かない（${first}）`);
            /* つなぎと、キーボードで着ける表の囲み（tabindex="0"、2026-12-15）の数だけ Tab を押す。 */
            const links = await page.evaluate(() => document.querySelectorAll('a[href], [tabindex="0"]').length);
            let shown = 0;
            for (let i = 0; i < links; i++) {
              const vis = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return false; const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
              if (vis) shown++;
              await page.keyboard.press('Tab');
            }
            ok(shown === links, `${f}: キーボードの枠が見えるつなぎと囲み ${shown} / ${links}`);
            const moving = await page.evaluate(() => { const c = document.querySelector('.hero .cut'); return c ? getComputedStyle(c).animationName : 'none'; });
            ok(moving === 'none', `${f}: 動きを減らす設定でも斬り筋が動く`);
            await page.emulateMedia({ media: 'print' });
            const pr = await page.evaluate(() => {
              const hid = [...document.querySelectorAll('.hero, .band')].every((e) => getComputedStyle(e).display === 'none') && [...document.querySelectorAll('.card, .plaque, main')].every((e) => getComputedStyle(e).boxShadow === 'none');
              return { hid, over: document.documentElement.scrollWidth - window.innerWidth };
            });
            ok(pr.hid && pr.over <= 0, `${f}: 印刷で頭の絵を出す、またははみ出す`);
          }
          if (opts.shots && (f === 'index.html' || f === 'taijutsu.html' || f === 'keiko.html' || f === 'index.en.html') && width !== 360) {
            await ctx.close();
            const c2 = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: scheme, deviceScaleFactor: 2 });
            const p2 = await c2.newPage();
            await p2.goto(base + f, { waitUntil: 'load' });
            await p2.waitForTimeout(1500);
            await p2.screenshot({ path: path.join(opts.shots, `${f.replace('.html', '')}-${width}-${scheme}.png`), fullPage: width === 390 });
            await c2.close();
            continue;
          }
          await ctx.close();
        }
      }
      /* 動きを許す設定では、斬り筋が一度だけ引かれる（はじめの頁だけ）。 */
      if (f === 'index.html') {
        const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
        const page = await ctx.newPage();
        await page.goto(base + f);
        const a = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.hero .cut')); return [s.animationName, s.animationIterationCount]; });
        ok(a[0] !== 'none' && a[1] === '1', `${f}: 動きを許す設定で、斬り筋が一度だけ引かれない（${a.join(' ')}）`);
        await ctx.close();
      }
    }
    /* 入れ子の道の 404 も、資源を読めて崩れない。 */
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
    const r = await page.goto(base + 'a/b/none.html');
    const styled = await page.evaluate(() => getComputedStyle(document.body).fontFamily.length > 10);
    ok(r.status() === 404 && styled && errors.length === 0, '入れ子の道の 404 が崩れる');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
  return { n, bad };
}

function copySite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tkr-site-'));
  fs.cpSync(path.join(ROOT, 'site'), dir, { recursive: true });
  return dir;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--shots') {
    const out = path.resolve(args[1]);
    fs.mkdirSync(out, { recursive: true });
    await run(path.join(ROOT, 'site'), { shots: out });
    console.log('写しを撮りました：' + out);
    return;
  }
  if (args[0] === '--break') {
    const cases = [
      ['幅の広い箱を足す', (d) => fs.appendFileSync(path.join(d, 'assets', 'style.css'), '\nmain::after { content: ""; display: block; width: 2000px; height: 1px; }\n')],
      ['キーボードの枠を消す', (d) => fs.appendFileSync(path.join(d, 'assets', 'style.css'), '\n:focus-visible { outline: none; }\n')],
      ['斬り筋を動きを減らす設定でも動かす', (d) => fs.appendFileSync(path.join(d, 'assets', 'style.css'), '\n.hero .cut { animation: cut 1s infinite; }\n')],
      ['下の欄の暴力の断りを隠す', (d) => fs.appendFileSync(path.join(d, 'assets', 'style.css'), '\n.vow-foot { display: none; }\n')],
      ['外の画像を読む', (d) => { const f = path.join(d, 'legal.html'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</main>', '<img src="https://example.com/x.png" alt="">\n</main>')); }],
      ['印刷で頭の絵を出す', (d) => fs.appendFileSync(path.join(d, 'assets', 'style.css'), '\n@media print { .hero, .band { display: block; } }\n')],
    ];
    let caught = 0;
    for (const [name, mutate] of cases) {
      const d = copySite();
      mutate(d);
      const { bad } = await run(d);
      fs.rmSync(d, { recursive: true, force: true });
      console.log((bad.length ? '  落ちる ' : '  落ちない ') + name);
      if (bad.length) caught++;
    }
    console.log(`壊して確かめる：${caught} / ${cases.length} 通りで落ちました。`);
    process.exit(caught === cases.length ? 0 : 1);
  }
  const { n, bad } = await run(path.join(ROOT, 'site'));
  for (const b of bad) console.log('  落ちる ' + b);
  console.log(bad.length ? `${n} 件のうち ${bad.length} 件が通りませんでした。` : `${n} 件すべて通りました。`);
  process.exit(bad.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
