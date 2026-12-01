#!/usr/bin/env node
'use strict';
/* 天機剣理流のサイトを組む。src/*.md（日本語）と src/*.en.md（英語）から site/ を作る。
 * 依存は無い（Node の標準だけ）。同じ入力からは、いつも同じバイトを出す。
 * 頁にはスクリプトを置かない。CSS は assets/style.css の一枚だけで、style の属性も <style> も置かない。
 * 頭の絵（機の窓と一本の斬り筋）は、ここで φ から計算して SVG に描く。
 *
 *   node build.js            site/ を作り直す
 *   node build.js <出力先>    別の場所に作る（検査が site/ と突き合わせるのに使う）
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'site'));
const ORIGIN = 'https://tenki-kenri-ryu.vercel.app';
const REPO = 'https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu';
const UPDATED = '2026-12-01';
/* 名乗りの呼び方。ここ一か所で替えられる（src の {{TITLE}} に入る）。2026-12-01 に利用者が「理主」と決めた。 */
const TITLE = { ja: '理主', en: 'Master of Reason' };
/* Google Search Console の所有の確かめの値。空なら meta を置かない。値を受け取ったら、ここ一か所に入れる。 */
const GSC = 'UEPpX5mfnLlhOBTBTETu-PmRO_Y4L2SmjEiaq_U1Zf8';
/* IndexNow の鍵（2026-12-01。Claude が乱数から作った。ほかのサイトの鍵は使わない）。秘密ではない。build が site/<鍵>.txt に、中身も鍵そのものとして書く。
 * 送るのは verification/indexnow.js と .github/workflows/indexnow.yml。Google は IndexNow を読まず、sitemap を読む。 */
const INDEXNOW_KEY = '81ed98fac40acef391c5afa4edb7dc41';
/* sitemap の lastmod の控え。頁ごとに、中身が最後に変わった日（日本時間）と、その中身の SHA-256。node build.js が書く生成物。 */
const LASTMOD_FILE = path.join(ROOT, 'data', 'lastmod.json');
const LASTMOD_NOTE = 'sitemap の lastmod の控え（2026-12-01）。頁（site/ のファイル）ごとに、中身が最後に変わった日（日本時間）と、その中身の SHA-256。node build.js が書く生成物で、手で直さない。';
const sha256 = (t) => require('crypto').createHash('sha256').update(t).digest('hex');
const jstDay = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/* 頁の順と名。題は頁の h1 から取る。 */
const PAGES = ['index', 'riron', 'shukan', 'ryuha', 'settei', 'legal', 'terms', 'privacy', 'design'];
const NAV = {
  ja: [['riron', '理論'], ['shukan', '習慣'], ['ryuha', '流儀'], ['settei', '設定'], ['legal', '断り'], ['terms', '規約'], ['privacy', '個人情報'], ['design', '意匠']],
  en: [['riron', 'Theory'], ['shukan', 'Habits'], ['ryuha', 'Way'], ['settei', 'Lore'], ['legal', 'Notices'], ['terms', 'Terms'], ['privacy', 'Privacy'], ['design', 'Design']],
};
const T = {
  ja: {
    site: '天機剣理流', motto: '天の機を、剣の理で断つ', skip: '本文へ', other: 'English', otherLang: 'en',
    vow: ['天機剣理流は、暴力を推奨するものではありません。', '剣・斬る・太刀・型は、判断と自己訂正の比喩で、誰かを傷つけることの比喩ではありません。'],
    disclose: ['このサイトの文とコードは、運営者が Claude Code（Anthropic）の手を借りて書きました。Claude は著者ではありません。',
      '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。'],
    licence: '文と図は CC BY 4.0、コードは MIT です。',
    report: '誤りの知らせ', repo: 'リポジトリ', updated: '最終更新',
    desc: '根本卓哉の名乗り「天機剣理流' + TITLE.ja + '」と、その字義・五つの理・設定・断りの頁です。暴力を推奨するものではありません。',
    figure: '機の窓と一本の斬り筋の図。割引の値を 0 から 1 まで並べた線のうち、1/φ から 2/3 までの狭い窓を、傾き 1/φ の一本の線が斬っています。',
    notfound: ['頁が見つかりません', 'この頁はありません。', 'はじめの頁へ'],
  },
  en: {
    site: 'Tenki Kenri-ryū', motto: "Heaven's Moment, the Sword's Reason", skip: 'Skip to content', other: '日本語', otherLang: 'ja',
    vow: ['Tenki Kenri-ryū does not encourage violence.', 'The sword, cutting, the blade and the forms are metaphors for judgment and self-correction, not for harming anyone.'],
    disclose: ['The text and code of this site were written by the operator with the help of Claude Code (Anthropic). Claude is not an author.',
      'Nothing written by anyone other than the operator is given to any language model.'],
    licence: 'Text and figures under CC BY 4.0; code under the MIT licence.',
    report: 'Report an error', repo: 'Repository', updated: 'Last updated',
    desc: "Takuya Nemoto's self-given name, " + TITLE.en + " of Tenki Kenri-ryū, with its meanings, five principles, lore and notices. It does not encourage violence.",
    figure: 'The window of the moment and a single cut. On a line of discount values from 0 to 1, a narrow window from 1/φ to 2/3 is crossed by one line of slope 1/φ.',
    notfound: ['Page not found', 'This page does not exist.', 'Go to the first page'],
  },
};

const PHI = (1 + Math.sqrt(5)) / 2;
const r3 = (x) => Math.round(x * 1000) / 1000;

/* ---- 頭の絵 ---- */
function hero(lang) {
  /* 墨の版。機の窓は 1/φ から 2/3 までの光の柱で、斬り筋は窓の真ん中を傾き 1/φ で版の上下の端まで通る。
   * 斬り筋の右に、細い跡を一本残す（斬った跡を消さない）。 */
  const W = 1200, H = 300, x0 = 96, x1 = 1104, L = x1 - x0, axisY = 252;
  const at = (v) => r3(x0 + L * v);
  const a = 1 / PHI, b = 2 / 3;
  const xa = at(a), xb = at(b), xm = r3((xa + xb) / 2), ym = H / 2;
  const dy = H / 2, dx = r3(dy * PHI);
  const cut = [r3(xm - dx), ym + dy, r3(xm + dx), ym - dy];
  const gap = 24;
  const ticks = [[0, '0'], [0.5, '1/2'], [a, '1/φ'], [b, '2/3'], [1, '1']];
  const grain = [1 / PHI / PHI, 1 / PHI].map((g) => r3(H * g));
  const out = [];
  out.push(`<svg class="hero" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="hero-t">`);
  out.push(`<title id="hero-t">${esc(T[lang].figure)}</title>`);
  out.push(`<rect class="ground" width="${W}" height="${H}"/>`);
  for (const g of grain) out.push(`<line class="grain" x1="0" y1="${g}" x2="${W}" y2="${g}"/>`);
  out.push(`<rect class="window" x="${xa}" y="0" width="${r3(xb - xa)}" height="${H}"/>`);
  out.push(`<line class="axis" x1="${x0}" y1="${axisY}" x2="${x1}" y2="${axisY}"/>`);
  for (const [v, label] of ticks) {
    const x = at(v);
    out.push(`<line class="tick" x1="${x}" y1="${axisY - 7}" x2="${x}" y2="${axisY + 7}"/>`);
    const anchor = v === a ? 'end' : v === b ? 'start' : 'middle';
    const tx = v === a ? r3(x - 8) : v === b ? r3(x + 8) : x;
    out.push(`<text class="label" x="${tx}" y="${axisY + 32}" text-anchor="${anchor}">${esc(label)}</text>`);
  }
  out.push(`<line class="trace" x1="${r3(cut[0] + gap)}" y1="${cut[1]}" x2="${r3(cut[2] + gap)}" y2="${cut[3]}"/>`);
  out.push(`<line class="cut" pathLength="1" x1="${cut[0]}" y1="${cut[1]}" x2="${cut[2]}" y2="${cut[3]}"/>`);
  out.push('</svg>');
  return out.join('');
}
/* 頁の頭の細い帯：窓だけを描く。 */
function band() {
  const W = 1200, H = 24, x0 = 0, L = W;
  const xa = r3(x0 + L / PHI), xb = r3(x0 + (L * 2) / 3);
  return `<svg class="band" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><line class="axis" x1="0" y1="12" x2="${W}" y2="12"/><rect class="window" x="${xa}" y="2" width="${r3(xb - xa)}" height="20"/></svg>`;
}
/* 印（favicon と頭の印）：墨の正方形に、傾き 1/φ の一本の線と、窓の短い帯。 */
function mark(inline) {
  const S = 64, m = 32, dy = 24, dx = r3(dy * PHI);
  const body = `<rect class="m-ground" width="${S}" height="${S}" rx="0"/>`
    + `<rect class="m-window" x="${r3(S / PHI - 4)}" y="8" width="${r3((S * 2) / 3 - S / PHI + 8)}" height="${S - 16}"/>`
    + `<line class="m-cut" x1="${r3(m - dx)}" y1="${m + dy}" x2="${r3(m + dx)}" y2="${m - dy}"/>`;
  if (inline) return `<svg class="mark" viewBox="0 0 ${S} ${S}" aria-hidden="true" focusable="false">${body}</svg>`;
  /* ファイルとしての印は、CSS を読まないので色を属性で持つ。 */
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">`
    + `<rect width="${S}" height="${S}" fill="#15171a"/>`
    + `<rect x="${r3(S / PHI - 4)}" y="8" width="${r3((S * 2) / 3 - S / PHI + 8)}" height="${S - 16}" fill="#3b4b5c"/>`
    + `<line x1="${r3(m - dx)}" y1="${m + dy}" x2="${r3(m + dx)}" y2="${m - dy}" stroke="#e8e4dc" stroke-width="5" stroke-linecap="square"/></svg>\n`;
}

/* ---- 印の画素（favicon.ico・icon-192.png・apple-touch-icon.png、2026-12-01） ----
 * 印の SVG と同じ三つの形（墨の地・窓の帯・傾き 1/φ の線）を、一画素を 4×4 の点で数えて塗る。
 * 外の道具を使わず、毎回同じバイトになるように、PNG は色の表（PLTE）と、圧縮しない deflate で書く。 */
const MARK_RGB = { ground: [0x15, 0x17, 0x1a], window: [0x3b, 0x4b, 0x5c], cut: [0xe8, 0xe4, 0xdc] };
const ICONS = { ico: [16, 32, 48], png: { 'icon-192.png': 192, 'apple-touch-icon.png': 180 } };
function markPixels(n) {
  const S = 64, m = 32, dy = 24, dx = dy * PHI, half = 2.5;
  const wx0 = r3(S / PHI - 4), wx1 = wx0 + r3((S * 2) / 3 - S / PHI + 8), wy0 = 8, wy1 = S - 8;
  const ax = m - dx, ay = m + dy, bx = m + dx, by = m - dy, ux = bx - ax, uy = by - ay, len = Math.hypot(ux, uy);
  const counts = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let g = 0, w = 0, c = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
      const x = ((i + (a + 0.5) / 4) * S) / n, y = ((j + (b + 0.5) / 4) * S) / n;
      const t = ((x - ax) * ux + (y - ay) * uy) / len, d = Math.abs((x - ax) * uy - (y - ay) * ux) / len;
      if (d <= half && t >= -half && t <= len + half) c++;
      else if (x >= wx0 && x <= wx1 && y >= wy0 && y <= wy1) w++;
      else g++;
    }
    counts.push([g, w, c]);
  }
  return counts;
}
const CRC_TABLE = Array.from({ length: 256 }, (_, k) => { let c = k; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function storedZlib(raw) {
  const parts = [Buffer.from([0x78, 0x01])];
  for (let o = 0; o < raw.length || o === 0; o += 65535) {
    const blk = raw.subarray(o, Math.min(o + 65535, raw.length)), last = o + 65535 >= raw.length ? 1 : 0, h = Buffer.alloc(5);
    h[0] = last; h.writeUInt16LE(blk.length, 1); h.writeUInt16LE(blk.length ^ 0xffff, 3);
    parts.push(h, blk);
    if (last) break;
  }
  let a = 1, b = 0; for (const x of raw) { a = (a + x) % 65521; b = (b + a) % 65521; }
  const ad = Buffer.alloc(4); ad.writeUInt32BE(((b << 16) | a) >>> 0);
  parts.push(ad);
  return Buffer.concat(parts);
}
function markPng(n) {
  const counts = markPixels(n), keys = [...new Set(counts.map((k) => k.join(',')))].sort(), index = new Map(keys.map((k, i) => [k, i]));
  const plte = Buffer.concat(keys.map((k) => { const [g, w, c] = k.split(',').map(Number); return Buffer.from([0, 1, 2].map((ch) => Math.round((g * MARK_RGB.ground[ch] + w * MARK_RGB.window[ch] + c * MARK_RGB.cut[ch]) / 16))); }));
  const raw = Buffer.alloc(n * (n + 1));
  for (let j = 0; j < n; j++) { raw[j * (n + 1)] = 0; for (let i = 0; i < n; i++) raw[j * (n + 1) + 1 + i] = index.get(counts[j * n + i].join(',')); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 3; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('PLTE', plte), chunk('IDAT', storedZlib(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function markIco(sizes) {
  const pngs = sizes.map(markPng), head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = 6 + 16 * sizes.length;
  const dir = Buffer.concat(sizes.map((n, k) => { const e = Buffer.alloc(16); e[0] = n % 256; e[1] = n % 256; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(pngs[k].length, 8); e.writeUInt32LE(off, 12); off += pngs[k].length; return e; }));
  return Buffer.concat([head, dir, ...pngs]);
}

/* ---- Markdown（このサイトが使う分だけ） ---- */
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function inline(s, lang) {
  const parts = [];
  let t = String(s);
  t = t.replace(/`([^`]+)`/g, (_, c) => { parts.push(`<code>${esc(c)}</code>`); return `\u0000${parts.length - 1}\u0000`; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    parts.push(`<a href="${esc(url)}">${esc(label)}</a>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  t = esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => parts[Number(i)]);
}
function slug(text, used) {
  let base = text.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 's';
  let s = base, i = 2;
  while (used.has(s)) s = base + '-' + i++;
  used.add(s);
  return s;
}
function md(src, lang) {
  src = src.split('{{TITLE}}').join(TITLE[lang]);
  const lines = src.replace(/\r/g, '').split('\n');
  const html = [];
  let para = [], list = [], title = '', inSection = false;
  const used = new Set();
  const joiner = lang === 'ja' ? '' : ' ';
  const NANORI = [`天機剣理流${TITLE.ja} 根本卓哉`, `Takuya Nemoto, ${TITLE.en} of Tenki Kenri-ryū`];
  const flushP = () => {
    if (!para.length) return;
    const text = para.join(joiner);
    html.push(NANORI.includes(text) ? `<p class="nanori">${inline(text, lang)}</p>` : `<p>${inline(text, lang)}</p>`);
    para = [];
  };
  const flushL = () => { if (list.length) { html.push('<ul>' + list.map((x) => `<li>${inline(x, lang)}</li>`).join('') + '</ul>'); list = []; } };
  const closeSection = () => { if (inSection) { html.push('</section>'); inSection = false; } };
  for (const line of lines) {
    let m;
    if (line.trim() === '::: settei') {
      flushP(); flushL(); closeSection();
      html.push(`<div class="settei" role="note" aria-label="${lang === 'ja' ? '設定（創作）' : 'Lore (fiction)'}">`);
      continue;
    }
    if (line.trim() === ':::') { flushP(); flushL(); closeSection(); html.push('</div>'); continue; }
    if ((m = /^(#{1,4}) (.*)$/.exec(line))) {
      flushP(); flushL();
      const level = m[1].length, text = m[2];
      if (level === 1) { title = text; continue; }
      const id = slug(text, used);
      if (level === 2) {
        closeSection();
        const vow = text === '暴力を推奨しない' || text === 'No encouragement of violence';
        html.push(`<section${vow ? ' class="vow"' : ''} aria-labelledby="${id}">`);
        inSection = true;
      }
      html.push(`<h${level} id="${id}">${inline(text, lang)}</h${level}>`);
      continue;
    }
    if ((m = /^- (.*)$/.exec(line))) { flushP(); list.push(m[1]); continue; }
    if (line.trim() === '') { flushP(); flushL(); continue; }
    flushL();
    para.push(line.trim());
  }
  flushP(); flushL(); closeSection();
  return { title, body: html.join('\n') };
}

/* ---- 頁 ---- */
const CSP = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";
function file(name, lang) { return name + (lang === 'en' ? '.en' : '') + '.html'; }
function href(name, lang) { return name === 'index' && lang === 'ja' ? './' : file(name, lang); }
function url(name, lang) { return ORIGIN + '/' + (name === 'index' && lang === 'ja' ? '' : file(name, lang)); }

function page(name, lang, title, body) {
  const t = T[lang], other = t.otherLang;
  const isIndex = name === 'index';
  const docTitle = isIndex ? `${t.site} ―― ${t.motto}` : `${title} | ${t.site}`;
  const nav = NAV[lang].map(([n, label]) => `<li><a href="${href(n, lang)}"${n === name ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('');
  const foot = [
    `<div class="vow-foot" lang="${lang}"><p>${esc(t.vow[0])}</p><p>${esc(t.vow[1])}</p></div>`,
    `<p>${esc(t.disclose[0])}</p>`,
    `<p>${esc(t.disclose[1])}</p>`,
    `<p>${esc(t.licence)} ${esc(t.updated)}：${UPDATED}</p>`,
    `<ul class="foot-links">${NAV[lang].slice(4).map(([n, label]) => `<li><a href="${href(n, lang)}">${esc(label)}</a></li>`).join('')}`
      + `<li><a href="${REPO}/issues/new?template=error-report.yml">${esc(t.report)}</a></li><li><a href="${REPO}">${esc(t.repo)}</a></li></ul>`,
  ].join('');
  const head = isIndex
    ? `<div class="masthead"><p class="kicker">${esc(t.motto)}</p><h1>${esc(t.site)}</h1></div><figure class="plate">${hero(lang)}</figure>`
    : `${band()}<h1>${inline(title, lang)}</h1>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
${GSC ? `<meta name="google-site-verification" content="${GSC}">\n` : ''}<title>${esc(docTitle)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url(name, lang)}">
<link rel="alternate" hreflang="ja" href="${url(name, 'ja')}">
<link rel="alternate" hreflang="en" href="${url(name, 'en')}">
<link rel="alternate" hreflang="x-default" href="${url(name, 'ja')}">
<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="stylesheet" href="assets/style.css">
<meta property="og:title" content="${esc(docTitle)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${url(name, lang)}">
<meta property="og:type" content="website">
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
<a class="brand" href="${href('index', lang)}">${mark(true)}<span>${esc(t.site)}</span></a>
<nav aria-label="${lang === 'ja' ? '頁' : 'Pages'}"><ul>${nav}</ul></nav>
<a class="lang" href="${href(name, other)}" hreflang="${other}" lang="${other}">${esc(t.other)}</a>
</header>
<main id="main" class="page-${name}">
${head}
${body}
</main>
<footer class="foot">${foot}</footer>
</body>
</html>
`;
}

function notFound(lang) {
  const t = T[lang];
  const body = `<section aria-labelledby="nf"><h2 id="nf">${esc(t.notfound[1])}</h2><p><a href="${lang === 'ja' ? '/' : '/index.en.html'}">${esc(t.notfound[2])}</a></p></section>`;
  /* 404 は入れ子の道からも開かれるので、資源を根からの道で読む。 */
  return page('index', lang, t.notfound[0], body)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(t.notfound[0])} | ${esc(t.site)}</title>`)
    .replace(/<main id="main" class="page-index">[\s\S]*<\/main>/, `<main id="main" class="page-404">${band()}<h1>${esc(t.notfound[0])}</h1>\n${body}\n</main>`)
    .replace(/href="assets\//g, 'href="/assets/')
    .replace(/href="(favicon\.ico|icon-192\.png|apple-touch-icon\.png)"/g, 'href="/$1"')
    .replace(/<link rel="canonical"[^>]*>\n<link rel="alternate"[^>]*>\n<link rel="alternate"[^>]*>\n<link rel="alternate"[^>]*>\n/, '')
    .replace(/<meta property="og:url"[^>]*>\n/, '')
    .replace(/href="(\.\/|[a-z0-9-]+(?:\.en)?\.html)"/g, (m0, h) => `href="/${h === './' ? '' : h}"`);
}

const VERCEL = {
  cleanUrls: false,
  headers: [{
    source: '/(.*)',
    headers: [
      { key: 'Content-Security-Policy', value: CSP + "; frame-ancestors 'none'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
    ],
  }],
};

function sitemap(lm) {
  const rows = [];
  for (const n of PAGES) for (const lang of ['ja', 'en']) {
    const d = (lm[file(n, lang)] || {}).date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) throw new Error('lastmod の控えに日が無い：' + file(n, lang));
    rows.push(`<url><loc>${url(n, lang)}</loc><lastmod>${d}</lastmod>`
      + `<xhtml:link rel="alternate" hreflang="ja" href="${url(n, 'ja')}"/><xhtml:link rel="alternate" hreflang="en" href="${url(n, 'en')}"/>`
      + `<xhtml:link rel="alternate" hreflang="x-default" href="${url(n, 'ja')}"/></url>`);
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + rows.join('\n') + '\n</urlset>\n';
}

function build(out, update = true) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  const was = fs.existsSync(LASTMOD_FILE) ? fs.readFileSync(LASTMOD_FILE, 'utf8') : '';
  const prev = was ? JSON.parse(was).pages : {};
  const lm = {};
  for (const n of PAGES) for (const lang of ['ja', 'en']) {
    const src = fs.readFileSync(path.join(ROOT, 'src', n + (lang === 'en' ? '.en' : '') + '.md'), 'utf8');
    const { title, body } = md(src, lang);
    const html = page(n, lang, title, body);
    fs.writeFileSync(path.join(out, file(n, lang)), html);
    const h = sha256(html), p = prev[file(n, lang)];
    lm[file(n, lang)] = p && (p.sha256 === h || !update) ? p : { date: update ? jstDay() : UPDATED, sha256: h };
  }
  const text = JSON.stringify({ _: LASTMOD_NOTE, pages: lm }, null, 2) + '\n';
  if (update && text !== was) { fs.mkdirSync(path.dirname(LASTMOD_FILE), { recursive: true }); fs.writeFileSync(LASTMOD_FILE, text); }
  fs.writeFileSync(path.join(out, '404.html'), notFound('ja'));
  fs.writeFileSync(path.join(out, '404.en.html'), notFound('en'));
  fs.copyFileSync(path.join(ROOT, 'assets', 'style.css'), path.join(out, 'assets', 'style.css'));
  fs.writeFileSync(path.join(out, 'assets', 'mark.svg'), mark(false));
  fs.writeFileSync(path.join(out, 'favicon.ico'), markIco(ICONS.ico));
  for (const [f, n] of Object.entries(ICONS.png)) fs.writeFileSync(path.join(out, f), markPng(n));
  fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap(lm));
  fs.writeFileSync(path.join(out, INDEXNOW_KEY + '.txt'), INDEXNOW_KEY);
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  fs.writeFileSync(path.join(out, 'vercel.json'), JSON.stringify(VERCEL, null, 2) + '\n');
}

if (require.main === module) build(OUT);
module.exports = { build, ICONS, markPng, markIco, PAGES, PHI, CSP, ORIGIN, UPDATED, T, md, TITLE, GSC, INDEXNOW_KEY, LASTMOD_FILE, sha256 };
