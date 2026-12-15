#!/usr/bin/env node
'use strict';
/* 天機剣理流を、本の形の PDF に組む（2026-12-15）。サイトに公開した日ごとの姿を記録する一次資料（データセット）として、外の保管の場に置ける形にする。
 * 表紙（題・著者・版と日・資料について）、目次、本文、奥付（題名・著者・発行者・発行日・版・サイトの URL・ライセンス・もとのリポジトリとコミット）を置く。
 * もとのコミットは、組んだときの HEAD の完全な hash。入力（src/・build.js・assets/style.css・tools/book.js）に commit していない変更があれば組まない。
 * 所属は書かない。DOI も書かない（無いものは書かない）。
 * 本文は src/ の文から、build.js の md() で組む。画面の写しではない。
 *
 * 名乗りの呼び方（build.js の TITLE）は、本のどこにも置かない。本はサイトの外に置かれて残り、名乗りの例外はサイトの中に限るためである。
 * そのため、はじめの頁と流儀の頁の名乗りの節を外し、TITLE の差し込みが一つでも残れば止まる。
 *
 *   node tools/book.js           book/ に日本語と英語の PDF を組み、book/book.json に版・日・頁の数・SHA-256 を記す
 *   node tools/book.js --check   一時の場所に組み直し、book/ の PDF とバイトまで同じかを見る（同じ Chromium と同じ書体の手元でだけ意味がある）
 *
 * 要るもの：playwright（Chromium）、pdftotext（目次の頁の番号を、組んだ PDF から読む）、書体 Noto Sans CJK JP。
 * 同じ src/ と、同じ Chromium と書体からは、同じバイトを出す。Chromium が書く作成日と更新日は、版の日に書き換える（字数を変えないので、PDF の索引はずれない）。 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const B = require(path.join(ROOT, 'build.js'));

/* 版。中身が変われば版を上げる。main にある版と同じ番号のまま中身を変える組み直しは、止める（版ごとに一つの中身）。 */
const BOOK = { edition: 2, date: '2026-12-16' };
const FILES = { ja: B.BOOK_FILES[0], en: B.BOOK_FILES[1] };
const RECORD = path.join(ROOT, 'book', 'book.json');
const RECORD_NOTE = '本の形の PDF の控え（2026-12-15）。node tools/book.js が書く生成物で、手で直さない。source_sha256 は、目次の頁の番号を入れる前の本の HTML の SHA-256。';
const FONT = 'Noto Sans CJK JP';
/* 本文の書体に無い記号（体系の章の数式の記号の一部）だけを受ける書体。ほかの書体に流れないよう、二つだけを名指しする。 */
const FONT2 = 'DejaVu Sans';
/* 本の中身を決める入力。もとのコミットに、これらの今の中身がそのまま入っていること。 */
const INPUTS = ['src', 'build.js', 'assets/style.css', 'tools/book.js', 'verification/legal-matrix.json'];

/* 本に入れる頁（章）。はじめの頁は「はじめに」、免責事項は付録にする。決まりの頁のうち、サイトの運営の頁（規約・個人情報・求めと連絡・参加の規程・ファンクラブの案・改訂の方針・名称と権利・意匠・このサイトについて・適法性の説明）は入れない。 */
const CHAPTERS = ['index', 'riron', 'taikei', 'taijutsu', 'keiko', 'kata', 'dan', 'ryuha', 'ayumi', 'kishido', 'yougo', 'bigaku', 'faq', 'legal'];
/* 相対型（2026-12-15、利用者が決めた）。本には、暴力の手ほどきと読めるものを置かない。相対型は、名と、体系の中の位置（掟・要・体系の欄）と、安全の欄と、
 * 節の頭の断り（当てずに止める、絞め・関節を含まない、受身を身につけるまで崩しで止める）だけを置き、拍・運び・役・目的・誤りの欄と図を外す。
 * 一人型（相手なしで、手刀を空で振る型）は、サイトのとおりに置く。サイトの頁は変えない。 */
const PAIRED = {
  kata: { ja: ['相対型の譜', ['掟', '要', '体系', '安全']], en: ['Paired forms, beat by beat', ['Precept', 'Fundamentals', 'System', 'Safety']] },
  keiko: { ja: ['相対型', ['安全']], en: ['Paired forms', ['Safety']] },
};
const PAIRED_NOTE = { ja: 'この本には、相対型の運びと拍と図を載せない。名と、体系の中の位置と、安全の欄だけを置く。',
  en: 'This book leaves out the course, the beats and the figures of the paired forms; it keeps only their names, their place in the system and the safety lines.' };
/* 外す節（h2 の字）。名乗りの節と、サイトの頁の一覧。 */
const DROP = { index: { ja: ['名乗り', '頁'], en: ['The self-given name', 'Pages'] }, ryuha: { ja: ['名乗り'], en: ['The self-given name'] } };

const W = {
  ja: { motto: '天の機を、剣の理で断つ', author: '根本卓哉', toc: '目次', intro: 'はじめに', appendix: '付録', colophon: '奥付', chap: (k) => `第${k}章`,
    edition: (n) => `第${n}版`, notice: '最初に断ること',
    about: (url, date) => `この本は、ウェブサイト「天機剣理流」（${url}）の ${date} の時点の中身を、一冊の本の形にまとめたものです。`,
    safety: '体術の稽古には、けがの危険があります。安全についての断りは、付録の免責事項にあります。',
    fields: ['題名', '著者', '発行者', '発行日', '版', 'サイト', 'ライセンス', 'もとのリポジトリ', 'もとのコミット'],
    sourceHead: '資料について',
    source: (date, url, repo, commit) => `この本は、創作武術である天機剣理流が、サイト（${url}）に ${date} の時点で公開していた姿を記録する一次資料です。本文は、リポジトリ ${repo} のコミット ${commit} の文から組みました。`,
    ident: 'この本の根本卓哉は、ORCID 0009-0000-1406-0547 の根本卓哉です。同姓同名の別の方とは関係がありません。',
    disclose: 'この本の文と、本を組むコードは、根本卓哉が Claude Code（Anthropic）の手を借りて書きました。中身の責任は、根本卓哉が負います。Claude は著者ではありません。',
    made: `本文の書体は ${FONT}（SIL Open Font License 1.1）で、それに無い記号の一部は ${FONT2}（DejaVu Fonts License）です。リポジトリ tenki-kenri-ryu の tools/book.js が、サイトの文から組みました。` },
  en: { motto: "Heaven's Moment, the Sword's Reason", author: 'Takuya Nemoto', toc: 'Contents', intro: 'Introduction', appendix: 'Appendix', colophon: 'Colophon', chap: (k) => `Chapter ${k}`,
    edition: (n) => `Edition ${n}`, notice: 'Notices first',
    about: (url, date) => `This book gathers, in the form of a single book, the content of the website “Tenki Kenri-ryū” (${url}) as of ${date}.`,
    safety: 'Training in the body art carries a risk of injury. The notices on safety are in the Disclaimer in the appendix.',
    fields: ['Title', 'Author', 'Publisher', 'Date of publication', 'Edition', 'Website', 'Licence', 'Source repository', 'Source commit'],
    sourceHead: 'About this document',
    source: (date, url, repo, commit) => `This book is a primary source that records the created martial art Tenki Kenri-ryū as published on its website (${url}) as of ${date}. The text was set from the sources at commit ${commit} of the repository ${repo}.`,
    ident: 'The Takuya Nemoto of this book is the holder of ORCID 0009-0000-1406-0547, and is unrelated to anyone else of the same name.',
    disclose: 'The text of this book and the code that sets it were written by Takuya Nemoto with the help of Claude Code (Anthropic). Takuya Nemoto is responsible for the content. Claude is not an author.',
    made: `The typeface is ${FONT} (SIL Open Font License 1.1); a few symbols it lacks are set in ${FONT2} (DejaVu Fonts License). The book was set from the text of the site by tools/book.js in the tenki-kenri-ryu repository.` },
};
/* はじめの断り（表紙の次の頁）。サイトの決めた文と同じ。 */
const NOTICE = {
  ja: ['天機剣理流は、暴力を推奨するものではありません。', '剣・斬り・型は、身を律する理と稽古の言葉であり、人を傷つけるためのものではありません。',
    '天機剣理流は、根本卓哉が創った創作武術です。', '伝統の流派ではなく、どの流派の系譜にも属しません。', '天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。'],
  en: ['Tenki Kenri-ryū does not encourage violence.', 'The sword, the cut and the forms are words for the reason that governs the body and for training; they are not for harming anyone.',
    'Tenki Kenri-ryū is a martial art created by Takuya Nemoto.', 'It is not a traditional school and belongs to the lineage of no school.', 'Tenki Kenri-ryū has no relation to any existing school or any organisation.'],
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
/* 散文の一文。URL とコミットの hash は、行の途中で切らない（切ると字を読む道具が、行末の - を落とす）。 */
const prose = (s, lang) => B.jaWrap(esc(s), lang).replace(/https?:\/\/[^\s）)<]+|\b[0-9a-f]{40}\b/g, (m) => `<span class="nw">${m}</span>`);

/* 章の文：外す節を外し、最終更新の行と関連する著作の差し込みを外す。名乗りの呼び方の差し込みが残れば止める。 */
function chapterSrc(name, lang) {
  const text = fs.readFileSync(path.join(ROOT, 'src', name + (lang === 'en' ? '.en' : '') + '.md'), 'utf8').replace(/\r/g, '');
  const drop = ((DROP[name] || {})[lang]) || [], paired = (PAIRED[name] || {})[lang];
  const out = [];
  let skip = false, inPaired = false, seenPaired = false;
  for (const line of text.split('\n')) {
    const h2 = /^## (.*?)(?:\s*\{#[a-z0-9-]+\})?$/.exec(line);
    if (h2) { skip = drop.includes(h2[1]); inPaired = !!paired && h2[1] === paired[0]; }
    if (skip) continue;
    if (inPaired) {
      if (h2) { seenPaired = true; out.push(line, '', PAIRED_NOTE[lang]); continue; }
      if (/^\{\{FIG:p\d\}\}$/.test(line.trim())) continue;
      const item = /^- ([^：:]+)[：:]/.exec(line);
      if (item && !paired[1].includes(item[1])) continue;
    }
    if (/^(最終更新|Last updated)[：:]/.test(line) || line.trim() === '{{WORKS}}') continue;
    out.push(line);
  }
  const s = out.join('\n');
  for (const d of drop) if (!text.includes(`## ${d}\n`)) throw new Error(`${name}（${lang}）に外す節「${d}」が無い`);
  if (paired && !seenPaired) throw new Error(`${name}（${lang}）に相対型の節「${paired[0]}」が無い`);
  if (s.includes('{{TITLE}}')) throw new Error(`${name}（${lang}）に名乗りの呼び方の差し込みが残る`);
  return s;
}

/* 章の HTML。名は章ごとに c<番号>- を頭に付けて重ならないようにし、頁をつなぐ道は本の中の章へ、本に無い頁はサイトの URL へ向ける。 */
function chapterHtml(k, name, lang) {
  const { title, body } = B.md(chapterSrc(name, lang), lang);
  const pre = `c${k}-`;
  const inBook = (pg) => CHAPTERS.indexOf(pg);
  let h = body
    .replace(/ id="([^"]+)"/g, (_, id) => ` id="${pre}${id}"`)
    .replace(/ aria-labelledby="([^"]+)"/g, (_, id) => ` aria-labelledby="${pre}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${pre}${id})`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${pre}${id}"`)
    .replace(/href="(?:\.\/|([a-z0-9-]+?)(?:\.en)?\.html)(?:#([^"]+))?"/g, (m0, pg0, id) => {
      const pg = pg0 || 'index', j = inBook(pg);
      if (j >= 0) return `href="#c${j}${id ? '-' + id : ''}"`;
      return `href="${B.ORIGIN}/${pg}${lang === 'en' ? '.en' : ''}.html${id ? '#' + id : ''}"`;
    });
  return { title, body: h };
}

function css(lang) {
  const site = fs.readFileSync(path.join(ROOT, 'assets', 'style.css'), 'utf8');
  /* 図の線と面は、サイトの組み（.fig で始まる一行の決まり）をそのまま使う。色の名は、紙に刷る組に置き換える。 */
  const fig = site.split('\n').filter((l) => /^\.(card \.fig|fig)[^{]*\{[^}]*\}\s*$/.test(l)).join('\n');
  return `@page { size: A5; margin: 17mm 15mm 19mm; @bottom-center { content: counter(page); font-family: "${FONT}"; font-size: 7.5pt; color: #333; } }
@page cover { @bottom-center { content: none; } }
:root { --fg: #111; --muted: #3a3d42; --steel: #22364a; --accent: #23415f; --rule: #8a8a8a; --hair: #c9c9c9; --win: #dde3e9; --panel: #fff; --bg: #fff;
  --sans: "${FONT}"; --serif: "${FONT}"; }
* { font-family: "${FONT}", "${FONT2}" !important; }
html { font-size: 9pt; line-height: 1.8; color: var(--fg); background: #fff; font-variant-ligatures: none; hyphens: manual; line-break: strict;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; }
a { color: inherit; text-decoration: none; }
code { font-family: "${FONT}"; font-size: 0.95em; }
.cover { page: cover; break-after: page; height: 170mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; }
.cover svg { width: 26mm; height: 26mm; margin-bottom: 12mm; }
.cover h1 { font-size: 24pt; font-weight: 700; letter-spacing: ${lang === 'ja' ? '0.3em' : '0.04em'}; margin: 0 0 4mm; }
.cover .motto { font-size: 10pt; letter-spacing: ${lang === 'ja' ? '0.2em' : '0.02em'}; color: var(--muted); margin: 0 0 22mm; }
.cover .author { font-size: 13pt; letter-spacing: ${lang === 'ja' ? '0.2em' : '0.02em'}; margin: 0 0 3mm; }
.cover .edition { font-size: 9pt; color: var(--muted); margin: 0 0 14mm; }
.source { font-size: 7pt; line-height: 1.7; color: var(--muted); text-align: left; overflow-wrap: anywhere; margin: 0; }
.source-h { font-weight: 700; color: var(--fg); }
.nw { white-space: nowrap; }
.cover .source { max-width: 100mm; }
.colophon .source { margin: 0 0 3mm; }
.front { break-after: page; padding-top: 40mm; }
.front h1, .toc h1, .colophon h1 { font-size: 13pt; margin: 0 0 6mm; letter-spacing: ${lang === 'ja' ? '0.1em' : '0'}; }
.front p { margin: 0 0 2.5mm; }
.toc { break-after: page; }
.toc ol { list-style: none; margin: 0; padding: 0; }
.toc li { margin: 0; padding: 1.2mm 0; border-bottom: 0.5pt solid var(--hair); }
.toc a { display: flex; gap: 3mm; align-items: baseline; }
.toc .no { min-width: ${lang === 'ja' ? '12mm' : '17mm'}; color: var(--muted); }
.toc .t { flex: 1; }
.toc .p { min-width: 8mm; text-align: right; font-variant-numeric: tabular-nums; }
.chapter { break-before: page; }
.chapter > h1 { font-size: 15pt; line-height: 1.5; margin: 0 0 7mm; padding-bottom: 2.5mm; border-bottom: 0.75pt solid var(--fg); letter-spacing: ${lang === 'ja' ? '0.08em' : '0'}; }
.chapter > h1 .no { display: block; font-size: 8.5pt; font-weight: 400; color: var(--muted); letter-spacing: 0.1em; margin-bottom: 1mm; }
h2 { font-size: 11.5pt; line-height: 1.5; margin: 7mm 0 2mm; break-after: avoid; }
h3 { font-size: 9.5pt; line-height: 1.5; margin: 4mm 0 1.5mm; break-after: avoid; }
p { margin: 0 0 1.6mm; orphans: 2; widows: 2; }
${lang === 'ja' ? 'main p { text-align: justify; }' : ''}
ul, ol { margin: 0 0 2mm; padding-left: 5mm; }
li { margin: 0 0 0.8mm; }
section { margin: 0; }
.vow { border-left: 1.5pt solid var(--accent); padding: 0.5mm 0 0.5mm 3mm; margin: 0 0 4mm; }
.vow h2 { margin-top: 0; }
.card { border-top: 0.5pt solid var(--hair); padding-top: 0.5mm; margin: 3mm 0; }
.card h3 { margin-top: 2mm; }
.okite { list-style: none; padding: 0; margin: 2mm 0 3mm; }
.okite > li, .okite-card .plaque { border: 0.5pt solid var(--rule); padding: 2mm 3mm; margin: 0 0 2mm; break-inside: avoid; }
.okite-kanji { font-size: 15pt; letter-spacing: 0.2em; font-weight: 700; }
.okite-no { color: var(--muted); margin-right: 2mm; }
.okite-yomi, .okite-en, .okite .okite-gloss { display: block; }
.okite-yomi { font-size: 7.5pt; color: var(--muted); letter-spacing: 0.15em; margin: 0.5mm 0 0; }
.okite-card h3 { margin: 0; }
.okite-card .okite-en { display: block; font-size: 9.5pt; letter-spacing: 0; }
.ayumi { list-style: none; padding: 0 0 0 4mm; border-left: 0.5pt solid var(--rule); }
.ayumi li { margin: 0 0 2.5mm; }
.ayumi time { display: block; font-weight: 700; color: var(--steel); }
.table-wrap { margin: 3mm 0; }
table { width: 100%; border-collapse: collapse; font-size: 7.5pt; line-height: 1.6; }
caption { caption-side: top; text-align: left; font-weight: 700; color: var(--muted); padding: 0 0 1mm; }
th, td { text-align: left; vertical-align: top; padding: 1mm 1.2mm; border-bottom: 0.5pt solid var(--rule); }
thead th { border-bottom: 1pt solid var(--fg); }
tr, li, .fig { break-inside: avoid; }
${fig}
.fig { margin: 3mm 0 4mm; padding: 2mm; box-shadow: none; border: 0.5pt solid var(--hair); }
.card .fig { border-left: 0; border-right: 0; }
.fig-svg { max-height: 62mm; width: auto; max-width: 100%; margin: 0 auto; }
.fig figcaption { font-size: 7.5pt; line-height: 1.7; margin-top: 1.5mm; padding-left: 2mm; }
.colophon { break-before: page; padding-top: 6mm; }
.colophon dl { display: grid; grid-template-columns: ${lang === 'ja' ? '27mm' : '31mm'} 1fr; gap: 1.2mm 3mm; margin: 0 0 6mm; border-top: 0.75pt solid var(--fg); border-bottom: 0.75pt solid var(--fg); padding: 3mm 0; }
.colophon dt { color: var(--muted); white-space: nowrap; }
.colophon dd { margin: 0; overflow-wrap: anywhere; }
.colophon p { font-size: 7.5pt; color: var(--muted); margin: 0 0 1.5mm; }
`;
}

/* 本の HTML。pages は章（と奥付）ごとの始まりの頁。null のあいだは、目次に同じ幅の仮の番号を置く。 */
function html(lang, commit, pages = null) {
  if (!/^[0-9a-f]{40}$/.test(String(commit))) throw new Error('もとのコミットの hash が無い');
  const w = W[lang], t = B.T[lang], url = B.ORIGIN;
  const chapters = CHAPTERS.map((name, k) => {
    const { title, body } = chapterHtml(k, name, lang);
    const label = name === 'index' ? '' : name === 'legal' ? w.appendix : w.chap(k);
    const head = name === 'index' ? w.intro : title;
    return { k, name, label, head, html: `<section class="chapter" id="c${k}" aria-labelledby="c${k}-h"><h1 id="c${k}-h">${label ? `<span class="no">${esc(label)}</span>` : ''}${B.jaWrap(esc(head), lang)}</h1>\n${body}\n</section>` };
  });
  const entries = chapters.map((c) => ({ id: `c${c.k}`, label: c.label, head: c.head })).concat([{ id: 'colophon', label: '', head: w.colophon }]);
  const toc = `<nav class="toc" aria-labelledby="toc-h"><h1 id="toc-h">${esc(w.toc)}</h1><ol>`
    + entries.map((e, i) => `<li><a href="#${e.id}"><span class="no">${esc(e.label)}</span><span class="t">${B.jaWrap(esc(e.head), lang)}</span><span class="p">${pages ? pages[i] : '000'}</span></a></li>`).join('')
    + '</ol></nav>';
  const ed = w.edition(BOOK.edition);
  const dd = [t.site, w.author, w.author, BOOK.date, ed, `<a href="${url}/" class="nw">${url}</a>`, esc(t.licence), `<a href="${B.REPO}" class="nw">${B.REPO}</a>`, `<code class="nw">${commit}</code>`];
  const source = `<p class="source"><span class="source-h">${esc(w.sourceHead)}</span>${lang === 'ja' ? '　' : ' '}${prose(w.source(BOOK.date, url, B.REPO, commit), lang)}</p>`;
  const colophon = `<section class="colophon" id="colophon" aria-labelledby="colophon-h"><h1 id="colophon-h">${esc(w.colophon)}</h1><dl>`
    + w.fields.map((f, i) => `<dt>${esc(f)}</dt><dd>${i >= 5 ? dd[i] : B.jaWrap(esc(dd[i]), lang)}</dd>`).join('') + '</dl>' + source
    + [w.about(url, BOOK.date), w.ident, w.disclose, w.made].map((s) => `<p>${prose(s, lang)}</p>`).join('') + '</section>';
  const cover = `<section class="cover" aria-labelledby="cover-h">${B.mark(false).trim()}<h1 id="cover-h">${B.jaWrap(esc(t.site), lang)}</h1><p class="motto">${esc(w.motto)}</p>`
    + `<p class="author">${B.jaWrap(esc(w.author), lang)}</p><p class="edition">${esc(ed)}　${BOOK.date}</p>${source}</section>`;
  const front = `<section class="front" aria-labelledby="front-h"><h1 id="front-h">${esc(w.notice)}</h1>`
    + NOTICE[lang].concat([w.about(url, BOOK.date), w.safety]).map((s) => `<p>${prose(s, lang)}</p>`).join('') + '</section>';
  const doc = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${esc(t.site)}</title>
<style>
${css(lang)}</style>
</head>
<body>
${cover}
${front}
${toc}
<main>
${chapters.map((c) => c.html).join('\n')}
</main>
${colophon}
</body>
</html>
`;
  /* 本の中のつなぎの先が、どれも本の中にある。 */
  const ids = new Set([...doc.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of doc.matchAll(/href="#([^"]+)"/g)) if (!ids.has(id)) throw new Error(`${lang}：本の中のつなぎの先が無い：#${id}`);
  return doc;
}

/* 組んだ PDF の頁ごとの字（pdftotext）。字の間の空白と改行は、比べるときに除く。 */
function pdfPages(file) {
  return execFileSync('pdftotext', ['-enc', 'UTF-8', file, '-'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\f');
}
const squash = (s) => String(s).replace(/\s+/g, '');

/* 章の始まりの頁を、組んだ PDF の字から探す。章は新しい頁から始まり、頁の頭に章の見出しが来る。 */
function findStarts(lang, file) {
  const w = W[lang], pages = pdfPages(file).map(squash);
  const heads = CHAPTERS.map((name, k) => {
    const label = name === 'index' ? '' : name === 'legal' ? w.appendix : w.chap(k);
    const title = name === 'index' ? w.intro : B.md(chapterSrc(name, lang), lang).title;
    return squash(label + title);
  }).concat([squash(w.colophon + w.fields[0])]);
  const tocAt = pages.findIndex((p) => p.startsWith(squash(w.toc)));
  return heads.map((h) => {
    const i = pages.findIndex((p, j) => j > tocAt && p.startsWith(h));
    if (i < 0) throw new Error(`章の始まりが見つからない：${h.slice(0, 20)}`);
    return i + 1;
  });
}

/* Chromium が書く作成日と更新日を、版の日（日本時間の 0 時）に置き換える。字数を変えない。 */
function fixDates(buf) {
  const s = buf.toString('latin1');
  const want = `D:${BOOK.date.replace(/-/g, '')}000000+09'00'`;
  let n = 0;
  const out = s.replace(/\/(CreationDate|ModDate) \((D:\d{14}[+-]\d{2}'\d{2}')\)/g, (m0, k, d) => { n++; if (d.length !== want.length) throw new Error('日の字数が違う：' + d); return `/${k} (${want})`; });
  if (n !== 2) throw new Error(`作成日と更新日が ${n} か所`);
  return Buffer.from(out, 'latin1');
}

async function render(lang, outFile, commit) {
  const { chromium } = require('playwright');
  for (const f of [FONT, FONT2]) if (!execFileSync('fc-list', [`:family=${f}`], { encoding: 'utf8' }).trim()) throw new Error(`書体 ${f} が無い`);
  const browser = await chromium.launch();
  try {
    const print = async (h, file) => {
      const page = await browser.newPage();
      await page.setContent(h, { waitUntil: 'load' });
      await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
      await page.close();
      fs.writeFileSync(file, fixDates(fs.readFileSync(file)));
    };
    const first = html(lang, commit);
    await print(first, outFile);
    const starts = findStarts(lang, outFile);
    await print(html(lang, commit, starts), outFile);
    const again = findStarts(lang, outFile);
    if (again.join() !== starts.join()) throw new Error(`目次の番号を入れたら章の頁が動いた：${starts.join(',')} → ${again.join(',')}`);
    const pages = pdfPages(outFile).filter((p, i, a) => i < a.length - 1 || p.trim()).length;
    return { source_sha256: sha256(first), pages, starts, chromium: browser.version() };
  } finally {
    await browser.close();
  }
}

function readRecord() { try { return JSON.parse(fs.readFileSync(RECORD, 'utf8')); } catch (e) { return null; } }
function mainRecord() {
  try { return JSON.parse(execFileSync('git', ['show', 'main:book/book.json'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) { return null; }
}

async function main() {
  const check = process.argv[2] === '--check';
  const dir = check ? fs.mkdtempSync(path.join(os.tmpdir(), 'tkr-book-')) : path.join(ROOT, 'book');
  fs.mkdirSync(dir, { recursive: true });
  const rec = { _: RECORD_NOTE, fonts: [FONT, FONT2], editions: {} };
  const published = mainRecord(), old = readRecord();
  /* もとのコミット：組むときは HEAD（入力に commit していない変更が無いこと）、確かめるときは控えのもの。 */
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
  let commit;
  if (check) { commit = old && old.commit; if (!commit) throw new Error('控えにもとのコミットが無い'); }
  else {
    const dirty = git('status', '--porcelain', '--', ...INPUTS);
    if (dirty) throw new Error('入力に commit していない変更がある：\n' + dirty);
    commit = git('rev-parse', 'HEAD');
  }
  rec.commit = commit;
  for (const lang of ['ja', 'en']) {
    const file = path.join(dir, FILES[lang]);
    const r = await render(lang, file, commit);
    const p = published && published.editions && published.editions[lang];
    if (!check && p && p.edition === BOOK.edition && p.source_sha256 !== r.source_sha256) throw new Error(`${lang}：main にある第${p.edition}版と中身が違う。BOOK の版と日を上げる`);
    rec.chromium = r.chromium;
    rec.editions[lang] = { file: 'book/' + FILES[lang], edition: BOOK.edition, date: BOOK.date, pages: r.pages, starts: r.starts, source_sha256: r.source_sha256, pdf_sha256: sha256(fs.readFileSync(file)) };
  }
  if (check) {
    const bad = [];
    for (const lang of ['ja', 'en']) {
      const a = fs.readFileSync(path.join(dir, FILES[lang])), b = fs.existsSync(path.join(ROOT, 'book', FILES[lang])) ? fs.readFileSync(path.join(ROOT, 'book', FILES[lang])) : Buffer.alloc(0);
      if (!a.equals(b)) bad.push(`${FILES[lang]} が組み直したものとバイトで違う`);
      if (!old || JSON.stringify(old.editions[lang]) !== JSON.stringify(rec.editions[lang])) bad.push(`${lang} の控えが組み直したものと違う`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
    for (const b of bad) console.log('  落ちる ' + b);
    console.log(bad.length ? `本の組み直し：${bad.length} 件が違いました（Chromium ${rec.chromium}）。` : `本の組み直し：日英の PDF と控えが、バイトまで同じでした（Chromium ${rec.chromium}）。`);
    process.exit(bad.length ? 1 : 0);
  }
  fs.writeFileSync(RECORD, JSON.stringify(rec, null, 2) + '\n');
  for (const lang of ['ja', 'en']) console.log(`${rec.editions[lang].file}：${rec.editions[lang].pages} 頁、第${BOOK.edition}版 ${BOOK.date}`);
}

module.exports = { BOOK, INPUTS, PAIRED, PAIRED_NOTE, CHAPTERS, DROP, NOTICE, W, FILES, html, chapterSrc, squash, sha256 };
if (require.main === module) main().catch((e) => { console.error(e.message || e); process.exit(1); });
