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
/* 名乗りの呼び方。ここ一か所で替えられる（src の {{TITLE}} に入る）。2026-12-01 に利用者が「理主」と決め、2026-12-23 に利用者が「天機剣士」に改めた。 */
const TITLE = { ja: '天機剣士', en: 'Tenki Kenshi' };
/* Google Search Console の所有の確かめの値。空なら meta を置かない。値を受け取ったら、ここ一か所に入れる。 */
/* Search Console の所有の確かめの値。Google アカウントごとに一つ、並べて持つ（2026-12-08 に二つ目の値を足した）。空のあいだは meta を置かない。 */
const GSC = ['UEPpX5mfnLlhOBTBTETu-PmRO_Y4L2SmjEiaq_U1Zf8', 'HWemd_KiNp8n_TDdIuIGfVR2EGnCgBJC8JtojH7XbBU'];
/* IndexNow の鍵（2026-12-01。Claude が乱数から作った。ほかのサイトの鍵は使わない）。秘密ではない。build が site/<鍵>.txt に、中身も鍵そのものとして書く。
 * 送るのは verification/indexnow.js と .github/workflows/indexnow.yml。Google は IndexNow を読まず、sitemap を読む。 */
const INDEXNOW_KEY = '81ed98fac40acef391c5afa4edb7dc41';
/* sitemap の lastmod の控え。頁ごとに、中身が最後に変わった日（日本時間）と、その中身の SHA-256。node build.js が書く生成物。 */
const LASTMOD_FILE = path.join(ROOT, 'data', 'lastmod.json');
/* 本の形の PDF（2026-12-15）。tools/book.js が book/ に組み、ここでは site/book/ へ写すだけ（Playwright を要しないため）。 */
const BOOK_FILES = ['tenki-kenri-ryu.pdf', 'tenki-kenri-ryu.en.pdf'];
const LASTMOD_NOTE = 'sitemap の lastmod の控え（2026-12-01）。頁（site/ のファイル）ごとに、中身が最後に変わった日（日本時間）と、その中身の SHA-256。node build.js が書く生成物で、手で直さない。';
const sha256 = (t) => require('crypto').createHash('sha256').update(t).digest('hex');
const jstDay = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/* 頁の順と名。題は頁の h1 から取る。 */
const PAGES = ['index', 'riron', 'taikei', 'taijutsu', 'keiko', 'kata', 'dan', 'ryuha', 'ayumi', 'kishido', 'yougo', 'bigaku', 'faq', 'about', 'legal', 'legality', 'terms', 'privacy', 'requests', 'sanka', 'fanclub', 'kaitei', 'names', 'design'];
/* 上の欄に並べる頁（中身）と、下の欄に並べる頁（決まり）。 */
const NAV = {
  ja: [['riron', '理論'], ['taikei', '体系'], ['taijutsu', '体術'], ['keiko', '稽古'], ['kata', '型'], ['ryuha', '流儀'], ['kishido', '騎士道'], ['yougo', '用語'], ['bigaku', '美学'], ['faq', '問い']],
  en: [['riron', 'Theory'], ['taikei', 'System'], ['taijutsu', 'Body art'], ['keiko', 'Training'], ['kata', 'Forms'], ['ryuha', 'Way'], ['kishido', 'Chivalry'], ['yougo', 'Glossary'], ['bigaku', 'Aesthetics'], ['faq', 'Questions']],
};
const FOOT = {
  ja: [['about', 'このサイトについて'], ['legal', '免責事項'], ['legality', '適法性の説明'], ['terms', '利用規約'], ['privacy', '個人情報の取り扱い'], ['requests', '求めと連絡'], ['sanka', '参加の規程'], ['fanclub', 'ファンクラブの案'], ['kaitei', '改訂の方針'], ['names', '名称と権利'], ['design', '意匠']],
  en: [['about', 'About'], ['legal', 'Disclaimer'], ['legality', 'Legality'], ['terms', 'Terms'], ['privacy', 'Privacy'], ['requests', 'Requests'], ['sanka', 'Participation'], ['fanclub', 'Fan club (draft)'], ['kaitei', 'Revision policy'], ['names', 'Names and rights'], ['design', 'Design']],
};
const OKITE = [
  { no: '一', kanji: '正中不譲', yomi: 'せいちゅうゆずらず', gloss: '正中は自らのもの。誰にも明け渡さない。',
    origin: '理念「剣を己の象徴とする」。', link: '体術では、正中を外さず、己の拍子を保つことがこれにあたる。',
    en: { head: 'Yield not the centre', gloss: "The centre line is one's own. It is given up to no one.", origin: 'the founding idea, "the sword as one\'s own symbol".',
      link: "In the body art, this means not leaving the centre line and keeping one's own rhythm." } },
  { no: '二', kanji: '独立自足', yomi: 'どくりつじそく', gloss: '師にも群れにも頼らず、一人で足りる。',
    origin: '独我流の覚書。', link: '稽古では、一人の稽古を本体とすることがこれにあたる。',
    en: { head: 'Stand alone, suffice alone', gloss: 'Rely on neither teacher nor crowd; one person is enough.', origin: 'the memo on Dokuga-ryū.',
      link: 'In training, this means taking solo practice as the main body of training.' } },
  { no: '三', kanji: '機前先測', yomi: 'きぜんせんそく', gloss: '機は開けばすぐ閉じる。開く前に測り終える。',
    origin: '理論の「一つの理」の機。', link: '体術では、間を測り、相手の拍子から機を読んで入ることがこれにあたる。',
    en: { head: 'Measure before the moment opens', gloss: 'The moment closes as soon as it opens. The measuring is finished before it opens.', origin: 'the moment in "One reason" on the Theory page.',
      link: "In the body art, this means measuring the distance, reading the moment from the other's rhythm, and entering." } },
  { no: '四', kanji: '不握而断', yomi: 'にぎらずしてたつ', gloss: '掴めば掴んだ手に縛られる。握らず、線と拍子で断つ。',
    origin: '理念「私の象徴としての剣」。', link: '体術では、接点で線をずらし、正中と足の運びで崩すことがこれにあたる。',
    en: { head: 'Cut without gripping', gloss: 'What you seize binds the hand that seizes it. Without gripping, cut with line and beat.', origin: 'the founding idea, "the sword as my symbol".',
      link: 'In the body art, this means shifting the line at the point of contact and unbalancing with the centre line and footwork.' } },
  { no: '五', kanji: '断過存己', yomi: 'あやまちをたちておのれをそんす', gloss: '過ちは断ち、己は生かす。崩れを一つ見つけ、一つ正し、また試す。',
    origin: '根本卓哉が、公開した仕事の誤りを消さずに正してきた営み。', link: '稽古では、稽古の頁の稽古の学び方がこれにあたる。',
    en: { head: 'Cut the error, keep the self', gloss: 'Cut away the error and keep the self alive. Find one break, correct one, and try again.', origin: "Takuya Nemoto's practice of correcting published work without erasing its errors.",
      link: 'In training, this is How training is learned on the Training page.' } },
];
const T = {
  ja: {
    site: '天機剣理流', motto: '天の機を、剣の理で断つ', skip: '本文へ', other: 'English', otherLang: 'en',
    vow: ['天機剣理流は、暴力を推奨するものではありません。', '剣・斬り・型は、身を律する理と稽古の言葉であり、人を傷つけるためのものではありません。'],
    disclose: ['このサイトの文とコードは、運営者が Claude Code（Anthropic）の手を借りて書きました。Claude は著者ではありません。',
      '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。'],
    ident: ['このサイトの根本卓哉は、', 'ORCID 0009-0000-1406-0547', ' の根本卓哉です。同姓同名の別の方とは関係がありません。'],
    licence: '文と図は CC BY 4.0、コードは MIT です。',
    report: '誤りの知らせ', repo: 'リポジトリ', updated: '最終更新',
    desc: '根本卓哉が創った創作武術、天機剣理流。理念・流の掟・体術・稽古・理論・用語を記す。暴力を推奨するものではありません。',
    figure: '機の窓と一本の斬り筋の図。0 から 1 までの線のうち、1/φ から 2/3 までの狭い窓を、傾き 1/φ の一本の線が斬っています。',
    notfound: ['頁が見つかりません', 'この頁はありません。', 'はじめの頁へ'],
  },
  en: {
    site: 'Tenki Kenri-ryū', motto: "Heaven's Moment, the Sword's Reason", skip: 'Skip to content', other: '日本語', otherLang: 'ja',
    vow: ['Tenki Kenri-ryū does not encourage violence.', 'The sword, the cut and the forms are words for the reason that governs the body and for training; they are not for harming anyone.'],
    disclose: ['The text and code of this site were written by the operator with the help of Claude Code (Anthropic). Claude is not an author.',
      'Nothing written by anyone other than the operator is given to any language model.'],
    ident: ['The Takuya Nemoto of this site is the holder of ', 'ORCID 0009-0000-1406-0547', ', and is unrelated to anyone else of the same name.'],
    licence: 'Text and figures under CC BY 4.0; code under the MIT licence.',
    report: 'Report an error', repo: 'Repository', updated: 'Last updated',
    desc: 'Tenki Kenri-ryū, a martial art created by Takuya Nemoto: its founding idea, precepts, body art, training, theory and glossary. It does not encourage violence.',
    figure: 'The window of the moment and a single cut. On a line from 0 to 1, a narrow window from 1/φ to 2/3 is crossed by one line of slope 1/φ.',
    notfound: ['Page not found', 'This page does not exist.', 'Go to the first page'],
  },
};

const PHI = (1 + Math.sqrt(5)) / 2;
const r3 = (x) => Math.round(x * 1000) / 1000;

/* ---- 頭の絵 ---- */
function hero(lang) {
  /* 墨の版（2026-12-01 に組み直した）。版の高さは幅の 1/φ³。機の窓は 1/φ から 2/3 までの光の柱で、
   * 斬り筋は窓の真ん中を傾き 1/φ で版の上下の端まで通る。斬り筋の下に、にじみの太い線を一本、右に細い跡を一本置く。
   * φ は見た目の比であり、体の動きにとって最も良い比だという主張ではない。 */
  const W = 1200, H = r3(W / PHI ** 3), x0 = 96, x1 = 1104, L = x1 - x0, axisY = r3(H - 52);
  const at = (v) => r3(x0 + L * v);
  const a = 1 / PHI, b = 2 / 3;
  const xa = at(a), xb = at(b), xm = r3((xa + xb) / 2), ym = r3(H / 2);
  const dy = r3(H / 2), dx = r3(dy * PHI);
  const cut = [r3(xm - dx), r3(ym + dy), r3(xm + dx), r3(ym - dy)];
  const gap = 22;
  const ticks = [[0, '0'], [0.5, '1/2'], [a, '1/φ'], [b, '2/3'], [1, '1']];
  const grain = [1 / PHI / PHI, 1 / PHI].map((g) => r3(H * g));
  const out = [];
  out.push(`<svg class="hero" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="hero-t">`);
  out.push(`<title id="hero-t">${esc(T[lang].figure)}</title>`);
  out.push('<defs><linearGradient id="hero-win" x1="0" y1="0" x2="0" y2="1"><stop class="win-top" offset="0"/><stop class="win-bottom" offset="1"/></linearGradient></defs>');
  for (const g of grain) out.push(`<line class="grain" x1="0" y1="${g}" x2="${W}" y2="${g}"/>`);
  out.push(`<rect class="window" x="${xa}" y="0" width="${r3(xb - xa)}" height="${H}" fill="url(#hero-win)"/>`);
  out.push(`<line class="axis" x1="${x0}" y1="${axisY}" x2="${x1}" y2="${axisY}"/>`);
  for (const [v, label] of ticks) {
    const x = at(v);
    out.push(`<line class="tick" x1="${x}" y1="${r3(axisY - 7)}" x2="${x}" y2="${r3(axisY + 7)}"/>`);
    const anchor = v === a ? 'end' : v === b ? 'start' : 'middle';
    const tx = v === a ? r3(x - 8) : v === b ? r3(x + 8) : x;
    out.push(`<text class="label" x="${tx}" y="${r3(axisY + 32)}" text-anchor="${anchor}">${esc(label)}</text>`);
  }
  out.push(`<line class="trace" x1="${r3(cut[0] + gap)}" y1="${cut[1]}" x2="${r3(cut[2] + gap)}" y2="${cut[3]}"/>`);
  out.push(`<line class="bleed" x1="${cut[0]}" y1="${cut[1]}" x2="${cut[2]}" y2="${cut[3]}"/>`);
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
/* ---- 共有のカード（og.png、2026-12-01） ----
 * 頭の版と同じ窓と斬り筋を、1200×630 の画素に数えて描く。字は置かない（書体の権利が絡むため）。
 * 毎回同じバイトになるよう、deflate は固定ハフマンで、ここに書いた手順だけで縮める（距離 1 と一行上の繰り返しだけを探す）。 */
const OG = { W: 1200, H: 630, rgb: { ground: [0x15, 0x18, 0x1c], window: [0x33, 0x46, 0x5a], bleed: [0x40, 0x4c, 0x59], trace: [0x39, 0x41, 0x4b], axis: [0x8e, 0x8a, 0x82], cut: [0xef, 0xeb, 0xe3] } };
function deflateFixed(raw) {
  const out = []; let acc = 0, nb = 0;
  const bits = (v, n) => { for (let i = 0; i < n; i++) { acc |= ((v >> i) & 1) << nb; if (++nb === 8) { out.push(acc); acc = 0; nb = 0; } } };
  const huff = (code, len) => { for (let i = len - 1; i >= 0; i--) bits((code >> i) & 1, 1); };
  const lit = (v) => (v < 144 ? huff(0x30 + v, 8) : v < 256 ? huff(0x190 + v - 144, 9) : v < 280 ? huff(v - 256, 7) : huff(0xc0 + v - 280, 8));
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = DB.map((_, i) => (i < 2 ? 0 : Math.floor((i - 2) / 2)));
  const emitMatch = (len, dist) => {
    let li = LB.length - 1; while (LB[li] > len) li--; lit(257 + li); bits(len - LB[li], LE[li]);
    let di = DB.length - 1; while (DB[di] > dist) di--; huff(di, 5); bits(dist - DB[di], DE[di]);
  };
  bits(1, 1); bits(1, 2);
  const row = raw.rowLen;
  for (let i = 0; i < raw.length;) {
    let best = 0, bd = 0;
    for (const d of [1, row]) {
      if (i - d < 0) continue;
      let k = 0; while (k < 258 && i + k < raw.length && raw[i + k] === raw[i + k - d]) k++;
      if (k > best) { best = k; bd = d; }
    }
    if (best >= 3) { emitMatch(best, bd); i += best; } else { lit(raw[i]); i++; }
  }
  lit(256);
  if (nb) out.push(acc);
  return Buffer.from(out);
}
function ogPng() {
  const { W, H, rgb } = OG, x0 = W * 0.08, L = W * 0.84, a = 1 / PHI, b = 2 / 3;
  const xa = x0 + L * a, xb = x0 + L * b, xm = (xa + xb) / 2, ym = H / 2, dy = H / 2, dx = dy * PHI;
  const ax = xm - dx, ay = ym + dy, ux = 2 * dx, uy = -2 * dy, len = Math.hypot(ux, uy), axisY = H - 92;
  const dist = (x, y, off) => Math.abs((x - ax - off) * uy - (y - ay) * ux) / len;
  const cls = (x, y) => {
    if (dist(x, y, 0) <= 4.5) return 'cut';
    if (dist(x, y, 30) <= 1.8) return 'trace';
    if (Math.abs(y - axisY) <= 1.2 && x >= x0 && x <= x0 + L) return 'axis';
    if (dist(x, y, 0) <= 14) return 'bleed';
    if (x >= xa && x <= xb) return 'window';
    return 'ground';
  };
  const names = Object.keys(rgb), keys = new Map(), pal = [], raw = Buffer.alloc(H * (W + 1));
  for (let j = 0; j < H; j++) {
    raw[j * (W + 1)] = 0;
    for (let i = 0; i < W; i++) {
      const c = names.map(() => 0);
      for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) c[names.indexOf(cls(i + sx, j + sy))]++;
      const k = c.join(',');
      if (!keys.has(k)) { keys.set(k, pal.length); pal.push([0, 1, 2].map((ch) => Math.round(names.reduce((s, n, q) => s + c[q] * rgb[n][ch], 0) / 4))); }
      raw[j * (W + 1) + 1 + i] = keys.get(k);
    }
  }
  raw.rowLen = W + 1;
  const def = deflateFixed(raw);
  let s1 = 1, s2 = 0; for (const v of raw) { s1 = (s1 + v) % 65521; s2 = (s2 + s1) % 65521; }
  const ad = Buffer.alloc(4); ad.writeUInt32BE(((s2 << 16) | s1) >>> 0);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 3;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('PLTE', Buffer.from(pal.flat())),
    chunk('IDAT', Buffer.concat([Buffer.from([0x78, 0x01]), def, ad])), chunk('IEND', Buffer.alloc(0))]);
}

/* ---- 変更の知らせ（feed.xml、2026-12-01） ----
 * CHANGELOG.md の日ごとの節を、Atom の項目にする。中身は節の箇条をそのまま字で並べる。 */
function feed() {
  const text = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const parts = text.split(/^## (\d{4}-\d{2}-\d{2})\s*$/m).slice(1);
  const entries = [];
  for (let i = 0; i < parts.length; i += 2) entries.push({ date: parts[i], body: parts[i + 1].trim() });
  const x = (s) => esc(s);
  const items = entries.map((e) => `<entry><title>変更の記録 ${e.date}</title><id>tag:tenki-kenri-ryu.vercel.app,${e.date}:changelog</id><updated>${e.date}T00:00:00+09:00</updated>`
    + `<link rel="alternate" href="${REPO}/blob/main/CHANGELOG.md"/><content type="text">${x(e.body)}</content></entry>`).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ja"><title>天機剣理流 変更の記録</title><id>${ORIGIN}/feed.xml</id>`
    + `<updated>${entries.length ? entries[0].date : UPDATED}T00:00:00+09:00</updated><link rel="self" href="${ORIGIN}/feed.xml"/><link rel="alternate" href="${ORIGIN}/"/>`
    + `<author><name>根本卓哉</name><uri>https://orcid.org/0009-0000-1406-0547</uri></author>\n${items}\n</feed>\n`;
}
/* 構造化の資料（はじめの頁だけ）。ORCID で人を特定し、同姓同名の別の方と分ける。 */
function jsonld() {
  const o = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': ORIGIN + '/#website', url: ORIGIN + '/', name: '天機剣理流', alternateName: 'Tenki Kenri-ryū', inLanguage: ['ja', 'en'], author: { '@id': ORIGIN + '/#person' } },
    { '@type': 'Person', '@id': ORIGIN + '/#person', name: '根本卓哉', alternateName: 'Takuya Nemoto', sameAs: [ORCID],
      identifier: { '@type': 'PropertyValue', propertyID: 'ORCID', value: ORCID } }] };
  return `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>\n`;
}

function markIco(sizes) {
  const pngs = sizes.map(markPng), head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = 6 + 16 * sizes.length;
  const dir = Buffer.concat(sizes.map((n, k) => { const e = Buffer.alloc(16); e[0] = n % 256; e[1] = n % 256; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(pngs[k].length, 8); e.writeUInt32LE(off, 12); off += pngs[k].length; return e; }));
  return Buffer.concat([head, dir, ...pngs]);
}

/* 関連する著作（2026-12-01、利用者が求めた）。はじめの頁の頭に置く。
 * 2026-12-03 から、流派の名と最初の問いが実際に出た独我流の覚書だけを載せる。研究の稿と論考は、武術の裏付けに見えるので載せない。
 * 2026-12-16 に、利用者が求め、このサイトの成立を日付と変更の記録で確かめた稿（Zenodo のプレプリント）を二つ目に足した。
 * 武術の裏付けではなく、このサイトそのものの来歴の記録であり、本の形の PDF はこの欄を外して組む。
 * 番号は、どれも運営者の記録（cpsbvbng26-dotcom の docs/doi-index.md と catalog.json、各リポジトリの README）から写したもので、推測で書かない。
 * 写した所は verification/dois.json に記し、検査が、サイトに出る番号がそこにあるかを見る。
 * corr は、その著作が流のどこに対応するかと、それを展開した節。 */
const WORKS = [
  { title: '自己実験としての名乗り —— 非流派が独我流を名乗るとき、何が欠けるか', titleLang: 'ja', short: { ja: '独我流の覚書', en: 'The Dokuga-ryū memo' },
    kind: { ja: 'エッセイ。公開ノート（2026-09）', en: 'Essay; a public note (September 2026)' },
    ids: [['DOI', '10.5281/zenodo.22765695']],
    corr: [['ryuha', 'okite-2', '流の掟の二「独立自足」', 'Precept 2, 独立自足'], ['riron', 'adversarial', '流の最初の問い（一人の稽古が排除する三つ）', "The school's first question (the three things solo training leaves out)"]] },  { title: '創作武術の成立の事例研究 ―― 天機剣理流の一次資料と、公開の版管理の履歴による来歴の検証', titleLang: 'ja', short: { ja: '成立の稿', en: 'The founding paper' },
    kind: { ja: '稿。Zenodo のプレプリント（2026-12-16）', en: 'Paper; a preprint on Zenodo (16 December 2026)' },
    ids: [['DOI', '10.5281/zenodo.25253067']],
    corr: [['about', 'paper', 'このサイトについての「稿」', 'About this site, “The paper”']] },
];
const WORKS_T = {
  ja: { head: '関連する著作', lead: ['天機剣理流の名と最初の問いが出た根本卓哉自身の覚書と、このサイトの成立を記録から確かめた稿である。', 'どちらも査読を経ていない公開の文書で、番号は根本卓哉の記録から写した。'], corr: '対応', ids: '所在' },
  en: { head: 'Related works', lead: ["Takuya Nemoto's own memo, in which the name of Tenki Kenri-ryū and its first question appeared, and a paper that checks the founding of this site against its records.", "Neither has been peer reviewed; the identifiers are copied from Takuya Nemoto's records."], corr: 'Corresponds to', ids: 'Where' },
};
function idLink(kind, id) {
  if (kind === 'NDL') return `<span class="id">NDL ${esc(id)}</span>`;
  return `<a class="id" href="https://doi.org/${esc(id)}">${esc(kind)} ${esc(id)}</a>`;
}
function worksBlock(lang) {
  const t = WORKS_T[lang];
  const items = WORKS.map((w) => `<li class="work"><p class="work-title"${w.titleLang !== lang ? ` lang="${w.titleLang}"` : ''}>${esc(w.title)}</p>`
    + `<p class="work-kind">${esc(w.kind[lang])}</p>`
    + `<p class="work-ids">${esc(t.ids)}${lang === 'ja' ? '：' : ': '}${w.ids.map(([k, id]) => idLink(k, id)).join(lang === 'ja' ? '、' : ', ')}</p>`
    + `<p class="work-corr">${esc(t.corr)}${lang === 'ja' ? '：' : ': '}${w.corr.map(([pg, anchor, ja, en]) => `<a href="${file(pg, lang)}#${anchor}">${jaWrap(esc(lang === 'ja' ? ja : en), lang)}</a>`).join(lang === 'ja' ? '、' : '; ')}</p></li>`).join('');
  return `<aside class="works" aria-labelledby="works-h"><h2 id="works-h">${esc(t.head)}</h2>${t.lead.map((x) => `<p>${esc(x)}</p>`).join('')}<ol class="work-list">${items}</ol></aside>`;
}

/* ---- あゆみ（2026-12-15、利用者が世界観の資料を求めた） ----
 * 日のある記録だけを並べる。日は、変更の記録（CHANGELOG.md）に節のある日か、名の由来の日（2026-09-15、流儀の頁）に限り、検査が突き合わせる。
 * 系譜・先人・古い時代の由来・作った逸話は置かない。あゆみの頁の年表と、あゆみの図の点は、ここ一か所から出る。 */
const AYUMI = [
  { date: '2026-09-15', ja: 'プロフィールのサイト（リポジトリ cpsbvbng26-dotcom）に、独我流の頁 notes/solitary-school.html が置かれ、その題に「独我流 —— 天機剣理流格闘術」と記された（コミット b64d37c、日本時間の 17:01）。天機剣理流の名が、記録に出た最初の日である。',
    en: 'The page on Dokuga-ryū, notes/solitary-school.html, was put on the profile site (the repository cpsbvbng26-dotcom), with the title 「独我流 —— 天機剣理流格闘術」 (commit b64d37c, 17:01 Japan time). It is the first day on which the name Tenki Kenri-ryū appears in a record.' },
  { date: '2026-12-01', ja: 'この名を創作武術の名として立て、このサイトを置いた。名乗り、理念、流の掟、体術、稽古、騎士道、用語を記した。',
    en: 'The name was set up as the name of a created martial art, and this site was opened. The self-given name, the founding idea, the precepts, the body art, training, chivalry and the glossary were set down.' },
  { date: '2026-12-03', ja: '強さを、稽古が目指す身の働きとしてだけ書くことにし、理論の頁を改めた。体系の頁と、改訂の方針の頁を置いた。',
    en: 'Strength was from then on written only as the working of the body that training aims at, and the Theory page was revised. The System page and the Revision policy page were added.' },
  { date: '2026-12-04', ja: '参加の規程を置き、読む人が GitHub の issue と Discord で加われる形にした。免責事項に、法的な立場と守り手の節を置いた。',
    en: 'The Participation page was added, so that readers can take part through GitHub issues and Discord. Sections on legal status and on the keeper were added to the Disclaimer.' },
  { date: '2026-12-07', ja: '頁の文の主語を「この剣理」にそろえた。', en: 'The subject of the sentences on the pages was made “this art” throughout.' },
  { date: '2026-12-08', ja: '見た目を整えた。文は変えていない。', en: 'The look was refined; the text was not changed.' },
  { date: '2026-12-10', ja: '法的な危険を下げる点検を受けて、決まりの頁の文を直した。名乗りを使う場所に、ニコニコ大百科の「根本卓哉」の記事を足した。',
    en: 'After a review aimed at lowering legal risk, the text of the policy pages was corrected. The Niconico Pedia article “根本卓哉” was added to the places where the self-given name is used.' },
  { date: '2026-12-11', ja: '位置づけと、両側と比べる表を、はじめの頁に置いた。オフィシャルファンクラブの受け皿としても使う予定を書いた。',
    en: 'The positioning, and the table comparing it with both sides, were put on the first page. The plan to use the site also as the home of an official fan club was written down.' },
  { date: '2026-12-15', ja: '型の譜、段の目安、このあゆみ、ファンクラブの案の頁を置いた。図を足し、用語を広げた。はじめの頁の表を、表として組むようにした。',
    en: 'The pages Forms, beat by beat, Stage guide, this Chronology and the Fan club draft were added. Figures were added and the glossary was widened. The table on the first page is now set as a table.' },  { date: '2026-12-23', ja: '名乗りの呼び名を改めた。稿の年表と、このサイトが自らに置く条件を、Lean で確かめるようにした。',
    en: 'The title of the self-given name was changed. The chronology of the paper and the conditions this site sets on itself are now checked in Lean.' },
];
function ayumiList(lang) {
  return '<ol class="ayumi">' + AYUMI.map((a) => `<li><time datetime="${a.date}">${a.date}</time><span>${jaWrap(esc(a[lang]), lang)}</span></li>`).join('') + '</ol>';
}

/* ---- 適法性の表（verification/legal-matrix.json から組む、2026-12-01） ---- */
function legalMatrix(lang) {
  const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'legal-matrix.json'), 'utf8'));
  const T = lang === 'ja' ? { el: '要件', no: 'このサイトに無いもの', by: '保つ文', q: '条文の句', note: '注' } : { el: 'Elements', no: 'Absent from this site', by: 'Kept by', q: 'Statutory phrases', note: 'Note' };
  const label = (n) => (NAV[lang].concat(FOOT[lang]).find(([m]) => m === n) || [n, n])[1];
  return M.laws.map((law, i) => {
    const els = law.elements[lang];
    return `<div class="card law" id="law-${i + 1}"><h3 id="law-${i + 1}-h">${esc(law.head[lang])}</h3><ul>`
      + `<li>${T.el}${lang === 'ja' ? '：' : ': '}${els.map(esc).join(lang === 'ja' ? '、' : '; ')}</li>`
      + `<li>${T.no}${lang === 'ja' ? '：' : ': '}${esc(els[law.denied])}</li>`
      + `<li>${T.by}${lang === 'ja' ? '：' : ': '}${law.by.map((b) => `<a href="${file(b.page, lang)}">${esc(label(b.page))}</a>${lang === 'ja' ? '「' : ' “'}${esc(b[lang])}${lang === 'ja' ? '」' : '”'}`).join(lang === 'ja' ? '、' : '; ')}</li>`
      + (law.quotes.length ? `<li>${T.q}${lang === 'ja' ? '：' : ': '}${law.quotes.map((q) => `${jaWrap(esc(q.key), lang)}<q lang="${/^(GitHub|Vercel)/.test(q.key) ? 'en' : 'ja'}">${esc(q.text)}</q>`).join(lang === 'ja' ? '、' : '; ')}</li>` : '')
      + (law.note ? `<li>${T.note}${lang === 'ja' ? '：' : ': '}${esc(law.note[lang])}</li>` : '')
      + '</ul></div>';
  }).join('\n');
}

/* ---- 流の掟の一覧（はじめの頁） ---- */
function okiteList(lang) {
  return '<ol class="okite">' + OKITE.map((o, i) => `<li class="plaque"><span class="okite-no" lang="ja">${o.no}</span><span class="okite-kanji" lang="ja">${esc(o.kanji)}</span>`
    + `<span class="okite-yomi" lang="ja">${esc(o.yomi)}</span>`
    + (lang === 'ja' ? '' : `<span class="okite-en">${i + 1}. ${esc(o.en.head)}</span>`)
    + `<span class="okite-gloss">${esc(lang === 'ja' ? o.gloss : o.en.gloss)}</span></li>`).join('') + '</ol>';
}

/* ---- 体術の図（2026-12-01） ----
 * どれも数から描く。比は φ に拠るが、見た目の比であり、体の動きにとって最も良い比だという主張ではない。 */
const FIG = {
  seichu: { ja: ['正中線', '頭頂', '両足の間', '自然体で立つ人を前から見た図。頭頂から胸と腹の中央を通り、両足の間に下りる一本の線が正中線です。'],
    en: ['centre line', 'crown', 'between the feet', 'A person standing in the natural posture, seen from the front. The single line from the crown through the middle of chest and belly to between the feet is the centre line.'] },
  kamae: { ja: ['前足', '後ろ足', '相手の正中へ', '半身の構えの足を上から見た図。前足を半歩前に出し、体を斜めにして、前の手の指先を相手の正中へ向けます。'],
    en: ['front foot', 'rear foot', "toward the other's centre line", "The feet of the half-facing posture, seen from above. The front foot is half a step forward, the body is turned at an angle, and the front fingertips point toward the other's centre line."] },
  sabaki: { ja: ['入る', '開く', '回る', '相手の線', '体捌きの三つの線を上から見た図。入るは斜め前へ、開くは足を引いて向きを変え、回るは前足を軸に大きく向きを変えます。'],
    en: ['entering', 'opening', 'turning', "the other's line", "The three lines of body movement, seen from above. Entering goes diagonally forward, opening draws a foot back and changes direction, and turning pivots on the front foot."] },
  maai: { ja: ['近間', '一足一刀の間', '遠間', '己', '間合いの三つの距離の図。己の位置から、近間、一足一刀の間、遠間の順に遠くなります。'],
    en: ['near', 'one step, one cut', 'far', 'self', 'The three distances. From one\'s own position they lie, from nearest to farthest: near, one-step-one-cut, and far.'] },
  mitsunoma: { ja: ['打の間', '組の間', '寝の間', '床', '三つの間の図。打の間から組の間へ、組の間から床の上の寝の間へ、切れ目なくつながります。'],
    en: ['hitting range', 'holding range', 'ground range', 'floor', 'The three ranges. The hitting range runs into the holding range, and the holding range into the ground range on the floor, without a break.'] },
};
/* ---- 技域と型の図（2026-12-01、利用者が図解を重く見ると決めた） ----
 * どれも同じ言葉で描く：人は円と向きの短い線、足は角の丸い長方形、動きは矢、正中と線は破線、床は一本の線。
 * 上から見た図（足と体捌き）と、横から見た図（寝の間）と、前から見た図（正中と手刀）がある。数は手で置いた座標で、比の主張ではない。 */
const PLAN = (() => {
  const t = (x, y, s, a = 'middle') => `<text class="fig-label" x="${r3(x)}" y="${r3(y)}" text-anchor="${a}">${esc(s)}</text>`;
  const person = (x, y, deg, cls = '') => { const r = (deg * Math.PI) / 180; return `<circle class="fig-person${cls ? ' ' + cls : ''}" cx="${x}" cy="${y}" r="15"/><line class="fig-face${cls ? ' ' + cls : ''}" x1="${x}" y1="${y}" x2="${r3(x + 30 * Math.cos(r))}" y2="${r3(y + 30 * Math.sin(r))}"/>`; };
  const foot = (x, y, rot = 0, cls = '') => `<rect class="fig-foot${cls ? ' ' + cls : ''}" x="${r3(x - 8)}" y="${r3(y - 18)}" width="16" height="36" rx="7" transform="rotate(${rot} ${x} ${y})"/>`;
  const move = (pts) => `<path class="fig-move" d="M ${pts.map((p) => p.join(' ')).join(' L ')}"/>`;
  const curve = (x1, y1, cx, cy, x2, y2) => `<path class="fig-move" d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}"/>`;
  const dash = (x1, y1, x2, y2) => `<line class="fig-centre" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const line = (x1, y1, x2, y2, cls = 'fig-line') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const stop = (x, y, vertical = true) => vertical ? line(x, y - 16, x, y + 16, 'fig-stop') : line(x - 16, y, x + 16, y, 'fig-stop');
  const lying = (x1, x2, y) => `<rect class="fig-lying" x="${x1}" y="${y - 16}" width="${x2 - x1}" height="32" rx="16"/>`;
  const floor = (y) => line(30, y, 570, y, 'fig-line');
  /* 二行の字（「\n」で分ける）。二行のときは、一行目を上へ一行分あげる。 */
  const tl = (x, y, s, a = 'middle', cls = 'fig-label') => { const ls = String(s).split('\n'), y0 = y - 24 * (ls.length - 1);
    return `<text class="${cls}" x="${r3(x)}" y="${r3(y0)}" text-anchor="${a}">${ls.map((v, i) => (i ? `<tspan x="${r3(x)}" dy="24">${esc(v)}</tspan>` : esc(v))).join('')}</text>`; };
  const box = (x, y, w, h, s, cls = '') => `<rect class="fig-box${cls ? ' ' + cls : ''}" x="${x}" y="${y}" width="${w}" height="${h}"/>` + tl(x + w / 2, y + h / 2 + 7, s, 'middle', 'fig-strong');
  /* 凸包（単調鎖）。点の並びから、反時計回りの頂点を返す。 */
  const hull = (pts) => { const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of P.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const D = {
    tachiwaza: { L: { ja: ['前へ断つ', '後ろへ断つ', '横へ断つ', '支え', '相手の重心'], en: ['cut forward', 'cut backward', 'cut sideways', 'support', "the other's centre of gravity"] },
      cap: { ja: '立技の三つの系の図。相手の重心を、前の支えの外、後ろの支えの外、両足を結ぶ線の外へ導く、三つの向きを示します。', en: "The three families of standing techniques. The other's centre of gravity is led outside the front support, outside the rear support, or outside the line joining the two feet." },
      draw: (L) => [`<rect class="fig-base" x="262" y="150" width="76" height="76" rx="6"/>`, foot(275, 205, 0), foot(325, 172, 0), `<circle class="fig-self" cx="300" cy="188" r="7"/>`,
        move([[300, 150], [300, 62]]), move([[300, 228], [300, 318]]), move([[340, 188], [470, 188]]),
        t(300, 48, L[0]), t(300, 346, L[1]), t(478, 182, L[2], 'start'), t(250, 140, L[3], 'end'), t(250, 252, L[4], 'end')].join('') },
    atemi: { L: { ja: ['己の正中', '相手の正中', '一本の線', '当てずに止める'], en: ['own centre line', "the other's centre line", 'one line', 'stopped short'] },
      cap: { ja: '当身の線の図。己の正中から相手の正中へ、一本の線を通し、当てる手前で止めます。', en: "The line of atemi. One line runs from one's own centre line to the other's, and stops short of contact." },
      draw: (L) => [person(110, 200, 0), person(490, 200, 180), dash(110, 200, 490, 200), move([[140, 170], [436, 170]]), stop(452, 170),
        t(110, 250, L[0]), t(490, 250, L[1]), t(290, 156, L[2]), t(452, 136, L[3])].join('') },
    newaza: { L: { ja: ['床', '抑え：重さを正中の上に', '返し', '脱け'], en: ['floor', "pin: weight over the centre", 'reverse', 'slip out'] },
      cap: { ja: '寝技の図。横から見ています。抑えは、己の重さを正しい角度で相手の正中の上に置き、返しは角度を変えて上下を入れ替え、脱けは重さの乗っていない側へ抜けます。', en: "Ground techniques, seen from the side. Pinning places one's weight over the other's centre at the right angle; reversing changes the angle to exchange top and bottom; slipping out leaves toward the side that carries no weight." },
      draw: (L) => [floor(312), lying(170, 440, 296), `<circle class="fig-self" cx="305" cy="280" r="7"/>`, move([[250, 110], [298, 268]]),
        curve(470, 290, 520, 200, 450, 150), move([[160, 296], [70, 296]]),
        t(560, 336, L[0], 'end'), t(250, 96, L[1]), t(522, 180, L[2], 'start'), t(70, 280, L[3])].join('') },
    kumite: { L: { ja: ['掴まれた所', '親指の側へ角度を変える', '線を相手の正中へ'], en: ['where held', "turn toward the thumb's side", "line to the other's centre"] },
      cap: { ja: '組手破りの図。上から見ています。掴まれた所を引かず、掴んだ手の親指の側へ体の角度を変え、掴みが力を失った時に、己の線を相手の正中へ通します。', en: "Breaking a hold, seen from above. Without pulling the held part, the body turns toward the thumb's side of the holding hand, and when the hold loses its force, one's line is sent to the other's centre." },
      draw: (L) => [person(140, 220, 0), line(155, 220, 330, 220, 'fig-hold'), `<circle class="fig-self" cx="330" cy="220" r="6"/>`, person(410, 220, 180),
        curve(410, 190, 420, 110, 350, 96), dash(140, 220, 350, 110), t(330, 260, L[0]), t(400, 70, L[1]), t(200, 150, L[2], 'end')].join('') },
    k1: { L: { ja: ['正中線', '額の前', '胸の高さ', '手刀の線'], en: ['centre line', 'before the forehead', 'chest height', 'line of the hand-blade'] },
      cap: { ja: '一本目、正中の図。前から見ています。手刀を額の前まで上げ、正中に沿って胸の高さまで振り下ろします。', en: 'First solo form, the centre line, seen from the front. The hand-blade rises to the front of the forehead and comes down along the centre line to chest height.' },
      draw: (L) => [`<circle class="fig-body" cx="300" cy="62" r="26"/>`, line(232, 118, 368, 118, 'fig-body'), line(258, 210, 342, 210, 'fig-body'), dash(300, 24, 300, 346),
        move([[318, 70], [318, 196]]), t(280, 340, L[0], 'end'), t(390, 72, L[1], 'start'), t(390, 214, L[2], 'start'), t(390, 150, L[3], 'start')].join('') },
    k2: { L: { ja: ['一歩前へ（送り足）', '手刀を正中に', '一歩下がる'], en: ['one step forward (following step)', 'hand-blade on the centre', 'one step back'] },
      cap: { ja: '二本目、一足の図。上から見ています。送り足で一歩前へ出て、同時に手刀を正中に振り下ろし、送り足で一歩下がって構えに戻ります。', en: 'Second solo form, one step, seen from above. One step forward with the following step, the hand-blade coming down the centre at the same time, then one step back to the posture.' },
      draw: (L) => [foot(300, 270, 0, 'ghost'), foot(250, 318, -30, 'ghost'), foot(300, 160, 0), foot(250, 208, -30), move([[300, 250], [300, 184]]), move([[250, 298], [250, 232]]),
        curve(380, 170, 420, 230, 380, 290), line(300, 110, 300, 140, 'fig-cut'), t(200, 150, L[0], 'end'), t(316, 100, L[1], 'start'), t(430, 236, L[2], 'start')].join('') },
    k3: { L: { ja: ['前足を斜め前へ', '後ろ足を引く', '九十度開く'], en: ['front foot diagonally forward', 'rear foot drawn back', 'open ninety degrees'] },
      cap: { ja: '三本目、開きの図。上から見ています。前足を斜め前へ入れ、後ろ足を引いて体を開き、向きを九十度変えます。', en: 'Third solo form, opening, seen from above. The front foot steps diagonally forward and the rear foot draws back, opening the body to turn ninety degrees.' },
      draw: (L) => [person(260, 260, -90, 'ghost'), person(330, 190, 0), move([[272, 240], [318, 204]]), curve(260, 300, 200, 320, 190, 250),
        curve(270, 220, 300, 140, 360, 180), t(340, 300, L[0], 'start'), t(180, 240, L[1], 'end'), t(360, 140, L[2], 'start')].join('') },
    k4: { L: { ja: ['間を測る', '一歩入る', '斜めに一線'], en: ['measure the distance', 'one step in', 'one diagonal line'] },
      cap: { ja: '四本目、断ちの図。上から見ています。一呼吸のあいだ間を測り、前足から一歩入ると同時に、手刀を斜めに一線、正中を通して振り下ろします。', en: 'Fourth solo form, the cut, seen from above. After measuring the distance for one breath, one steps in from the front foot and at the same time brings the hand-blade down in one diagonal line through the centre.' },
      draw: (L) => [person(200, 270, -60, 'ghost'), person(280, 180, -60), move([[214, 250], [266, 200]]), line(370, 70, 250, 250, 'fig-cut'),
        line(110, 300, 110, 200, 'fig-tick'), line(100, 300, 120, 300, 'fig-tick'), line(100, 200, 120, 200, 'fig-tick'),
        t(96, 190, L[0], 'start'), t(230, 300, L[1], 'start'), t(384, 66, L[2], 'start')].join('') },
    k5: { L: { ja: ['前', '右', '後ろ', '左', '二呼吸保つ'], en: ['front', 'right', 'back', 'left', 'hold for two breaths'] },
      cap: { ja: '五本目、残心の図。上から見ています。断ち終えた位置で二呼吸のあいだ構えを保ち、前・右・後ろ・左へ順に向きを変えて、そのたびに構えを整えます。', en: 'Fifth solo form, remaining mind, seen from above. Posture is held for two breaths where the cut ended, then the body turns to front, right, back and left in order, setting the posture each time.' },
      draw: (L) => [person(300, 190, -90), curve(340, 130, 380, 150, 380, 190), curve(380, 230, 350, 270, 300, 270), curve(260, 270, 220, 250, 220, 190),
        t(300, 110, L[0]), t(392, 196, L[1], 'start'), t(300, 300, L[2]), t(208, 196, L[3], 'end'), t(560, 340, L[4], 'end')].join('') },
    p1: { L: { ja: ['受け手の線', '開きで外す', '側面', '当てずに止める'], en: ["the receiver's line", 'leave the line by opening', 'the side', 'stopped short'] },
      cap: { ja: '相対型の一本目、線外しの図。上から見ています。断ち手は、受け手の入りの線から開きで外れて側面に位置をとり、手刀を受け手の正中の前で止めます。', en: "First paired form, taking the line away, seen from above. The cutter leaves the receiver's line of entry by opening, takes the side, and stops the hand-blade in front of the receiver's centre." },
      draw: (L) => [person(300, 90, 90, 'other'), dash(300, 90, 300, 330), person(390, 220, 200), move([[300, 300], [372, 236]]), stop(318, 150, false),
        t(286, 340, L[0], 'end'), t(360, 300, L[1], 'start'), t(420, 226, L[2], 'start'), t(330, 136, L[3], 'start')].join('') },
    p2: { L: { ja: ['受け手', '断ち手', '接点', '前の支えの外へ'], en: ['receiver', 'cutter', 'point of contact', 'outside the front support'] },
      cap: { ja: '相対型の二本目、前断ちの図。上から見ています。断ち手は接点で線をずらし、受け手の重さを前の足の外へ導いて、前へ断ちます。', en: "Second paired form, cutting forward, seen from above. The cutter shifts the line at the point of contact and leads the receiver's weight outside the front foot, cutting forward." },
      draw: (L) => [person(300, 120, 90, 'other'), foot(280, 160, 0, 'other'), foot(322, 128, 0, 'other'), person(330, 270, -100), `<circle class="fig-self" cx="312" cy="204" r="6"/>`,
        move([[296, 136], [206, 236]]), t(250, 92, L[0], 'end'), t(360, 300, L[1], 'start'), t(330, 210, L[2], 'start'), t(196, 262, L[3])].join('') },
    p3: { L: { ja: ['受け手', '断ち手の入り', '後ろの支えの外へ'], en: ['receiver', "the cutter's entry", 'outside the rear support'] },
      cap: { ja: '相対型の三本目、後断ちの図。上から見ています。断ち手は入りの体捌きで受け手の側面に入り、己の正中を受け手の正中へ通して、受け手の重さを後ろの支えの外へ導きます。', en: "Third paired form, cutting backward, seen from above. The cutter enters to the receiver's side, sends their own centre into the receiver's, and leads the receiver's weight outside the rear support." },
      draw: (L) => [person(300, 170, 90, 'other'), person(372, 186, 200), move([[300, 310], [362, 206]]), dash(372, 186, 300, 170), move([[300, 150], [300, 56]]),
        t(270, 196, L[0], 'end'), t(340, 330, L[1], 'start'), t(300, 40, L[2])].join('') },
    p4: { L: { ja: ['掴まれた手首', '親指の側へ', '当てずに止める'], en: ['the wrist held', "toward the thumb's side", 'stopped short'] },
      cap: { ja: '相対型の四本目、解きの図。上から見ています。断ち手は掴まれた手首を引かず、掴んだ手の親指の側へ体の角度を変え、掴みが力を失った時に、手刀を受け手の正中の前で止めます。', en: "Fourth paired form, freeing, seen from above. The cutter does not pull the held wrist but turns toward the thumb's side of the holding hand, and when the hold loses its force, stops the hand-blade in front of the receiver's centre." },
      draw: (L) => [person(150, 200, 0, 'other'), line(165, 200, 320, 200, 'fig-hold'), `<circle class="fig-self" cx="320" cy="200" r="6"/>`, person(400, 200, 180),
        curve(400, 170, 410, 100, 340, 90), stop(186, 150), t(320, 240, L[0]), t(420, 80, L[1], 'start'), t(186, 124, L[2])].join('') },
    p5: { L: { ja: ['床', '抑え', '役を入れ替えて脱ける'], en: ['floor', 'pin', 'change roles and slip out'] },
      cap: { ja: '相対型の五本目、伏せの図。横から見ています。断ち手は受け手をあお向けに伏せさせ、己の重さを受け手の正中の上に正しい角度で置いて抑えます。役を入れ替え、重さの乗っていない側へ脱けます。', en: "Fifth paired form, laying down, seen from the side. The cutter lays the receiver on their back and pins by placing their own weight over the receiver's centre at the right angle. Roles are then exchanged, and the one pinned slips out to the side that carries no weight." },
      draw: (L) => [floor(312), lying(170, 440, 296), move([[260, 120], [300, 268]]), move([[440, 296], [530, 296]]),
        t(560, 336, L[0], 'end'), t(260, 104, L[1]), t(580, 262, L[2], 'end')].join('') },
    manabi: { L: { ja: ['試す', '崩れを見つける', '原因を一つに断つ', '正して試し直す', '確かめる'], en: ['try', 'find the break', 'cut the cause to one', 'correct and retry', 'confirm'] },
      cap: { ja: '稽古の学び方の図。試す、崩れを見つける、原因を一つに断つ、正して試し直す、確かめる、の五つが輪になって巡ります。流の掟の五、断過存己を、学び方の形にしたものです。', en: 'How training is learned. Try, find the break, cut the cause to one, correct and retry, confirm: five steps that go round in a ring. It gives the fifth precept, 断過存己, the form of a way of learning.' },
      draw: (L) => { const cx = 300, cy = 190, R = 118, o = []; const pt = (k) => { const a = -Math.PI / 2 + (2 * Math.PI * k) / 5; return [r3(cx + R * Math.cos(a)), r3(cy + R * Math.sin(a))]; };
        for (let k = 0; k < 5; k++) { const [x, y] = pt(k), [x2, y2] = pt(k + 1), mid = -Math.PI / 2 + (2 * Math.PI * (k + 0.5)) / 5;
          o.push(`<circle class="fig-node" cx="${x}" cy="${y}" r="9"/>`, `<path class="fig-move" d="M ${r3(cx + R * Math.cos(mid - 0.42))} ${r3(cy + R * Math.sin(mid - 0.42))} A ${R} ${R} 0 0 1 ${r3(cx + R * Math.cos(mid + 0.42))} ${r3(cy + R * Math.sin(mid + 0.42))}"/>`);
          const ax = x > cx + 5 ? 'start' : x < cx - 5 ? 'end' : 'middle', dx = ax === 'start' ? 18 : ax === 'end' ? -18 : 0, dy = y < cy - 60 ? -18 : y > cy + 60 ? 34 : 6; o.push(t(x + dx, y + dy, L[k], ax)); }
        return o.join(''); } },
    /* ---- 型の譜・段の目安・頁の組み・体系・印・あゆみの図（2026-12-15） ----
     * 同じ言葉で描く。箱は理と頁の組み、段は階、点は日。支持基底の図と印の図とあゆみの図は、数から計算する。 */
    embu: { L: { ja: ['一・二：始めの位置', '三：左右へ開く', '四：一歩入って断つ', '五：四方へ向きを変える', '終わりに一歩下がる', '前'],
      en: ['1, 2: starting place', '3: open left and right', '4: one step in, cut', '5: turn to four sides', 'step back at the end', 'front'] },
      cap: { ja: '通しの演武線の図。上から見ています。一本目と二本目は始めの位置で行い、三本目はそこから左右へ開いて戻ります。四本目で一歩入って断ち、その断ちを五本目の初めの断ちとして数え、同じ位置で四方へ向きを変えます。終わりに一歩下がって、始めの位置に戻ります。',
        en: 'The floor line of the run-through, seen from above. The first and second solo forms are done at the starting place, and the third opens to the left and right from there and comes back. The fourth steps in and cuts; that cut is counted as the opening cut of the fifth, which turns to the four sides on the same spot. At the end, one step back returns to the starting place.' },
      draw: (L) => { const ax = 300, ay = 286, bx = 300, by = 146, R = 44, o = [dash(300, 316, 300, 60), person(ax, ay, -90), person(bx, by, -90, 'ghost'),
        curve(282, 300, 244, 306, 244, 270), curve(318, 300, 356, 306, 356, 270), move([[292, ay - 22], [292, by + R + 8]]), move([[310, by + R + 8], [310, ay - 22]])];
        for (let k = 0; k < 4; k++) { const a0 = -Math.PI / 2 + (k * Math.PI) / 2 + 0.25, a1 = a0 + Math.PI / 2 - 0.5;
          o.push(`<path class="fig-move" d="M ${r3(bx + R * Math.cos(a0))} ${r3(by + R * Math.sin(a0))} A ${R} ${R} 0 0 1 ${r3(bx + R * Math.cos(a1))} ${r3(by + R * Math.sin(a1))}"/>`); }
        o.push(move([[60, 124], [60, 54]]), t(372, 300, L[0], 'start'), t(300, 352, L[1]), t(282, 236, L[2], 'end'), t(356, 100, L[3], 'start'), t(322, 236, L[4], 'start'), t(76, 66, L[5], 'start'));
        return o.join(''); } },
    michi: { L: { ja: ['基本', '型', '相対稽古', '応用', '極', '崩れが続けば、一つ前の段へ戻る'], en: ['Fundamentals', 'Forms', 'Paired\npractice', 'Application', 'The final\nstage', 'If breaks persist, go back one stage'] },
      cap: { ja: '稽古の段の図。基本・型・相対稽古・応用・極の順に上ります。段は理解の深まりの順で、級でも位でもありません。崩れが続くときは、一つ前の段へ戻ります。',
        en: 'The stages of training. They rise in the order fundamentals, forms, paired practice, application and the final stage. The stages are the order in which understanding deepens, not grades or ranks. When breaks persist, one goes back one stage.' },
      draw: (L) => { const x0 = 20, w = 112, h = 48, floorY = 300, o = [line(x0, floorY, x0 + 5 * w, floorY, 'fig-line')];
        for (let i = 0; i < 5; i++) { const x = x0 + i * w, top = floorY - h * (i + 1);
          o.push(`<rect class="fig-step" x="${x}" y="${top}" width="${w}" height="${floorY - top}"/>`, tl(x + w / 2, top - 14, L[i], 'middle', 'fig-label fig-small'));
          if (i) o.push(move([[x + 40, 326], [x - 40, 326]])); }
        o.push(t(300, 362, L[5]));
        return o.join(''); } },
    kozo: { L: { ja: ['理念と流の掟', '理論：一つの理', '体系：言明と証明', '体術：基本の要と四つの技域', '稽古：段・型・日々の稽古'],
      en: ['Founding idea and precepts', 'Theory: one reason', 'System: statements and proofs', 'Body art: fundamentals and four domains', 'Training: stages, forms, daily practice'] },
      cap: { ja: '中身の頁の組みの図。理念と流の掟から、理論の一つの理と、体系の言明が出ます。二つは体術の基本の要と四つの技域に通り、稽古の段と型と日々の稽古で、身に通します。',
        en: 'How the content pages fit together. The theory of one reason and the statements of the System both come from the founding idea and the precepts. Both run into the fundamentals and the four domains of the body art, which training carries into the body through stages, forms and daily practice.' },
      draw: (L) => [box(90, 18, 420, 50, L[0]), box(30, 112, 260, 50, L[1], 'win'), box(310, 112, 260, 50, L[2], 'win'), box(60, 206, 480, 50, L[3]), box(60, 300, 480, 50, L[4], 'win'),
        move([[250, 70], [170, 108]]), move([[350, 70], [430, 108]]), move([[160, 164], [250, 202]]), move([[440, 164], [350, 202]]), move([[300, 258], [300, 296]])].join('') },
    shiji: { L: { ja: ['両足を並べた立ち', '半身の立ち', 'S', 'g', '前'], en: ['feet side by side', 'half-facing', 'S', 'g', 'front'] },
      cap: { ja: '支持基底と余裕の図。上から見ています。左は両足を腰幅に並べた立ち、右は半身の立ちです。点線の多角形が支持基底 S、点が g、円は g を中心に S に収まる最も大きい円で、その半径が余裕 m(g) です。どちらの g も、余裕が最も大きくなる位置に置いています。矢は、g を S の外へ出すのに最も小さい動きの向きで、いちばん近い縁へ垂直に向かいます（T1）。左の太い線は、余裕を最も大きくする点の集まりで、両足の間の中点を含みます（T2）。',
        en: 'The support base and the margin, seen from above. On the left, the feet stand side by side at hip width; on the right, in the half-facing posture. The dotted polygon is the support base S, the dot is g, and the circle is the largest circle centred on g that fits in S; its radius is the margin m(g). In both, g is placed where the margin is largest. The arrow is the direction of the smallest movement that takes g out of S, perpendicular to the nearest edge (T1). The thick line on the left is the set of points that make the margin largest, and it contains the midpoint between the feet (T2).' },
      draw: (L) => { const o = [];
        const panel = (cx, cy, feet, title, showSet) => {
          const pts = feet.flatMap(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]]), H = hull(pts);
          const E = H.map((p, i) => { const q = H[(i + 1) % H.length], ex = q[0] - p[0], ey = q[1] - p[1], n = Math.hypot(ex, ey), nx = ey / n, ny = -ex / n; return { nx, ny, c: nx * p[0] + ny * p[1] }; });
          const m = (x, y) => Math.min(...E.map((e) => e.c - e.nx * x - e.ny * y));
          const xs = H.map((p) => p[0]), ys = H.map((p) => p[1]), mx = xs.reduce((s, v) => s + v, 0) / H.length, my = ys.reduce((s, v) => s + v, 0) / H.length;
          let best = -Infinity, g = null; const top = [];
          for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.5) for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) {
            const v = m(x, y);
            if (v > best + 1e-9) { best = v; g = [x, y]; top.length = 0; top.push([x, y]); }
            else if (Math.abs(v - best) <= 1e-9) { top.push([x, y]); if (Math.hypot(x - mx, y - my) < Math.hypot(g[0] - mx, g[1] - my)) g = [x, y]; }
          }
          const j = E.findIndex((e) => Math.abs(e.c - e.nx * g[0] - e.ny * g[1] - best) <= 1e-9), P = (x, y) => [r3(cx + x), r3(cy + y)];
          for (const [a, b, c, d] of feet) o.push(`<rect class="fig-foot" x="${r3(cx + a)}" y="${r3(cy + b)}" width="${c - a}" height="${d - b}" rx="7"/>`);
          o.push(`<polygon class="fig-base" points="${H.map(([x, y]) => P(x, y).join(',')).join(' ')}"/>`, `<circle class="fig-ring" cx="${P(...g)[0]}" cy="${P(...g)[1]}" r="${r3(best)}"/>`);
          const tx = top.map((p) => p[0]);
          if (showSet && Math.max(...tx) - Math.min(...tx) > 2) o.push(line(...P(Math.min(...tx), g[1]), ...P(Math.max(...tx), g[1]), 'fig-cut'));
          o.push(move([P(...g), P(g[0] + best * E[j].nx, g[1] + best * E[j].ny)]), `<circle class="fig-self" cx="${P(...g)[0]}" cy="${P(...g)[1]}" r="6"/>`);
          o.push(t(cx, 50, title), t(cx + Math.min(...xs) - 12, cy + Math.max(...ys) + 26, L[2], 'end'));
          if (showSet) o.push(t(P(...g)[0] + 10, P(...g)[1] + 24, L[3], 'start'));
        };
        panel(150, 190, [[-84, -53, -42, 53], [42, -53, 84, 53]], L[0], true);
        panel(450, 196, [[0, -120, 42, -14], [-63, -8, -21, 98]], L[1], false);
        o.push(move([[300, 250], [300, 170]]), t(300, 280, L[4]));
        return o.join(''); } },
    shirushi: { L: { ja: ['地：墨の正方形', '窓の帯：\nS/φ − 4 から 2S/3 + 4', '線：傾き 1/φ、\n中心を通る'], en: ['Ground: a square of ink', 'Window band:\nS/φ − 4 to 2S/3 + 4', 'Line: slope 1/φ,\nthrough the centre'] },
      cap: { ja: '印の成り立ちの図。印は、一辺 S の墨の正方形に、窓の帯と一本の線を置いた形です。窓の帯は、左の端が S/φ − 4、右の端が 2S/3 + 4 です。線は正方形の中心を通り、傾きは 1/φ です。favicon と頭の印は、どれもこの形から描きます。',
        en: 'How the mark is made. The mark is a square of ink with side S, carrying a window band and one line. The window band runs from S/φ − 4 on the left to 2S/3 + 4 on the right. The line passes through the centre of the square with slope 1/φ. The favicon and the mark at the head of each page are all drawn from this shape.' },
      draw: (L) => { const S = 64, k = 4, X = 40, Y = 57, m = 32, dy = 24, dx = dy * PHI, wx0 = S / PHI - 4, wx1 = (S * 2) / 3 + 4, at = (x, y) => [r3(X + k * x), r3(Y + k * y)];
        const o = [`<clipPath id="fig-shirushi-clip"><rect width="${S}" height="${S}"/></clipPath>`,
          `<g transform="translate(${X} ${Y}) scale(${k})" clip-path="url(#fig-shirushi-clip)"><rect class="m-ground" width="${S}" height="${S}"/>`
          + `<rect class="m-window" x="${r3(wx0)}" y="8" width="${r3(wx1 - wx0)}" height="${S - 16}"/><line class="m-cut" x1="${r3(m - dx)}" y1="${m + dy}" x2="${r3(m + dx)}" y2="${m - dy}"/></g>`];
        const yl = m - (56 - m) / PHI;
        o.push(line(...at(60, 4), 330, 80), line(...at(44, 50), 330, 244), line(...at(56, yl), 330, 150));
        o.push(tl(336, 86, L[0], 'start'), tl(336, 250, L[1], 'start'), tl(336, 156, L[2], 'start'));
        return o.join(''); } },
    ayumi: { L: { ja: ['名が記録に出た日', 'サイトを置いてからの記録'], en: ['the name first recorded', 'records since the site was set up'] },
      cap: { ja: 'あゆみの図。2026 年の日を、月と日で記しています。名が記録に出た日から、サイトを置いた日までのあいだは、詰めて描いています。サイトを置いてからは、変更の記録に節のある日ごとに、一つずつ点を打っています。',
        en: 'The chronology. Dates in 2026 are given as month and day. The stretch from the day the name was first recorded to the day the site was set up is drawn shortened. From the setting up of the site onward, there is one point for each day that has a section in the change log.' },
      draw: (L) => { const day = (d) => Date.parse(d + 'T00:00:00Z') / 864e5, first = AYUMI[0].date, rest = AYUMI.slice(1), d0 = day(rest[0].date), d1 = day(rest[rest.length - 1].date);
        const X = (d) => (d === first ? 50 : r3(140 + ((day(d) - d0) * 420) / Math.max(1, d1 - d0))), y = 190, o = [line(50, y, 88, y, 'fig-line'), line(108, y, 560, y, 'fig-line'),
          line(92, y + 10, 100, y - 10, 'fig-tick'), line(100, y + 10, 108, y - 10, 'fig-tick')];
        AYUMI.forEach((a, i) => { const x = X(a.date), up = i % 2 === 0;
          o.push(line(x, y - 14, x, y + 14, 'fig-tick'), `<circle class="fig-node" cx="${x}" cy="${y}" r="7"/>`, t(x, up ? y - 34 : y + 52, a.date.slice(5))); });
        o.push(t(50, 110, L[0], 'start'), line(140, 290, 560, 290, 'fig-line'), line(140, 282, 140, 298, 'fig-line'), line(560, 282, 560, 298, 'fig-line'), t(350, 324, L[1]));
        return o.join(''); } },
  };
  return D;
})();

function figure(name, lang) {
  if (PLAN[name]) {
    const P = PLAN[name], id = `fig-${name}`, desc = P.cap[lang];
    const defs = `<defs><marker id="${id}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fig-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>`;
    const body = P.draw(P.L[lang]).replace(/class="fig-move"/g, `class="fig-move" marker-end="url(#${id}-ar)"`);
    return `<figure class="fig"><svg class="fig-svg" viewBox="0 0 600 371" role="img" aria-labelledby="${id}"><title id="${id}">${esc(desc)}</title>${defs}${body}</svg><figcaption>${jaWrap(esc(desc), lang)}</figcaption></figure>`;
  }
  const L = FIG[name][lang], id = `fig-${name}`, desc = L[L.length - 1];
  const W = 600, H = r3(W / PHI), o = [];
  const text = (x, y, s, anchor = 'middle') => `<text class="fig-label" x="${r3(x)}" y="${r3(y)}" text-anchor="${anchor}">${esc(s)}</text>`;
  if (name === 'seichu') {
    const cx = W / 2, top = 24, bot = H - 24, head = r3((bot - top) / (PHI * PHI * PHI * 2));
    const sh = r3(top + head * 2 + (bot - top) / (PHI * PHI * PHI)), hip = r3(top + (bot - top) / PHI);
    o.push(`<circle class="fig-body" cx="${cx}" cy="${r3(top + head)}" r="${head}"/>`);
    o.push(`<line class="fig-body" x1="${r3(cx - 70)}" y1="${sh}" x2="${r3(cx + 70)}" y2="${sh}"/>`);
    o.push(`<line class="fig-body" x1="${r3(cx - 44)}" y1="${hip}" x2="${r3(cx + 44)}" y2="${hip}"/>`);
    o.push(`<line class="fig-body" x1="${r3(cx - 44)}" y1="${hip}" x2="${r3(cx - 52)}" y2="${bot}"/><line class="fig-body" x1="${r3(cx + 44)}" y1="${hip}" x2="${r3(cx + 52)}" y2="${bot}"/>`);
    o.push(`<line class="fig-centre" x1="${cx}" y1="${top}" x2="${cx}" y2="${bot}"/>`);
    o.push(text(cx + 90, (sh + hip) / 2, L[0], 'start'), text(cx + 26, top + 8, L[1], 'start'), text(cx, bot + 18, L[2]));
  } else if (name === 'kamae') {
    const cx = W / 2 - 60, cy = H / 2 + 20, a = -Math.PI / 6, f = 46, w = 18;
    const foot = (x, y, rot) => `<rect class="fig-foot" x="${r3(x - w / 2)}" y="${r3(y - f / 2)}" width="${w}" height="${f}" rx="8" transform="rotate(${r3(rot)} ${r3(x)} ${r3(y)})"/>`;
    const fx = cx + 80, fy = cy - 60, bx = cx - 20, by = cy + 30;
    o.push(foot(fx, fy, 0), foot(bx, by, -50));
    o.push(`<line class="fig-centre" x1="${r3(bx)}" y1="${r3(by)}" x2="${r3(W - 40)}" y2="${r3(fy - (W - 40 - bx) * Math.tan(Math.PI / 12))}"/>`);
    o.push(text(fx, fy - 36, L[0]), text(bx - 40, by + 44, L[1]), text(W - 44, 34, L[2], 'end'));
  } else if (name === 'sabaki') {
    const x0 = W / 2, y0 = H / 2 + 30, r = r3(H / PHI / 2);
    o.push(`<line class="fig-line" x1="40" y1="${y0 - 90}" x2="${W - 40}" y2="${y0 - 90}"/>`, text(W - 44, y0 - 100, L[3], 'end'));
    o.push(`<circle class="fig-self" cx="${x0}" cy="${y0}" r="8"/>`);
    o.push(`<path class="fig-move" d="M ${x0} ${y0} L ${r3(x0 + r * 0.8)} ${r3(y0 - r * 0.9)}"/>`, text(x0 + r * 0.8 + 8, y0 - r * 0.9, L[0], 'start'));
    o.push(`<path class="fig-move" d="M ${x0} ${y0} A ${r} ${r} 0 0 0 ${r3(x0 - r)} ${r3(y0 + r * 0.2)}"/>`, text(x0 - r - 8, y0 + r * 0.2 + 18, L[1], 'end'));
    o.push(`<path class="fig-move" d="M ${r3(x0 + 30)} ${r3(y0 + 10)} A ${r3(r * 0.7)} ${r3(r * 0.7)} 0 1 1 ${r3(x0 + 30)} ${r3(y0 + 60)}"/>`, text(x0 + r * 0.95, y0 + r * 0.75, L[2], 'start'));
  } else if (name === 'maai') {
    const y = H / 2, x0 = 60, u = (W - 120) / (1 + PHI + PHI * PHI) * (PHI * PHI / (PHI * PHI));
    const d1 = u, d2 = u * PHI, d3 = u * PHI * PHI, sc = (W - 120) / d3;
    o.push(`<line class="fig-line" x1="${x0}" y1="${y}" x2="${W - 40}" y2="${y}"/>`, `<circle class="fig-self" cx="${x0}" cy="${y}" r="8"/>`, text(x0, y + 34, L[3]));
    [[d1, L[0]], [d2, L[1]], [d3, L[2]]].forEach(([d, s], k) => {
      const x = r3(x0 + d * sc);
      o.push(`<line class="fig-tick" x1="${x}" y1="${r3(y - 14)}" x2="${x}" y2="${r3(y + 14)}"/>`, text(x, y - 26 - (k % 2) * 22, s));
    });
  } else if (name === 'mitsunoma') {
    const y = H / 2 - 20, x0 = 60, x3 = W - 40, xs = [x0, r3(x0 + (x3 - x0) / PHI / PHI), r3(x0 + (x3 - x0) / PHI), x3], floor = r3(H - 40);
    o.push(`<rect class="fig-band-a" x="${xs[2]}" y="${r3(y - 18)}" width="${r3(xs[3] - xs[2])}" height="36"/>`, text((xs[2] + xs[3]) / 2, y - 28, L[0]));
    o.push(`<rect class="fig-band-b" x="${xs[1]}" y="${r3(y - 18)}" width="${r3(xs[2] - xs[1])}" height="36"/>`, text((xs[1] + xs[2]) / 2, y - 28, L[1]));
    o.push(`<rect class="fig-band-c" x="${xs[1]}" y="${r3(floor - 36)}" width="${r3(xs[2] - xs[1])}" height="36"/>`, text((xs[1] + xs[2]) / 2, floor - 46, L[2]));
    o.push(`<line class="fig-line" x1="${x0}" y1="${floor}" x2="${x3}" y2="${floor}"/>`, text(x3, floor + 22, L[3], 'end'));
    o.push(`<path class="fig-move" d="M ${xs[3]} ${y} L ${xs[1]} ${y} L ${xs[1]} ${r3(floor - 18)}"/>`, `<circle class="fig-self" cx="${x0}" cy="${y}" r="8"/>`);
  }
  const defs = `<defs><marker id="${id}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fig-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>`;
  const body = o.join('').replace(/class="fig-move"/g, `class="fig-move" marker-end="url(#${id}-ar)"`);
  return `<figure class="fig"><svg class="fig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}"><title id="${id}">${esc(desc)}</title>${defs}${body}</svg><figcaption>${jaWrap(esc(desc), lang)}</figcaption></figure>`;
}

/* ---- Markdown（このサイトが使う分だけ） ---- */
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 英語の頁に出る日本語の字（掟の四字、名、引いた語）に lang="ja" を付ける（2026-12-15）。読み上げと書体の選びが、日本語として扱う。
 * 漢字・平仮名・片仮名で始まる並びを一つの span にする。かぎ括弧と読点は、並びの中にあるときだけ含める。esc を通した字にだけ掛ける。 */
const JA_RUN = /[「『（]*[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}][\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}ー「」『』、。・（）：]*/gu;
function jaWrap(s, lang) { return lang === 'en' ? String(s).replace(JA_RUN, (m) => `<span lang="ja">${m}</span>`) : String(s); }
function inline(s, lang) {
  const parts = [];
  let t = String(s);
  t = t.replace(/`([^`]+)`/g, (_, c) => { parts.push(`<code>${esc(c)}</code>`); return `\u0000${parts.length - 1}\u0000`; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    parts.push(`<a href="${esc(url)}">${jaWrap(esc(label), lang)}</a>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  t = jaWrap(esc(t), lang).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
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
  const NANORI = [`${TITLE.ja} 根本卓哉`, `Takuya Nemoto, ${TITLE.en} of Tenki Kenri-ryū`];
  const flushP = () => {
    if (!para.length) return;
    const text = para.join(joiner);
    html.push(NANORI.includes(text) ? `<p class="nanori">${inline(text, lang)}</p>` : `<p>${inline(text, lang)}</p>`);
    para = [];
  };
  const flushL = () => { if (list.length) { html.push('<ul>' + list.map((x) => `<li>${inline(x, lang)}</li>`).join('') + '</ul>'); list = []; } };
  let inCard = false;
  const closeCard = () => { if (inCard) { html.push('</div>'); inCard = false; } };
  const closeSection = () => { closeCard(); if (inSection) { html.push('</section>'); inSection = false; } };
  /* 表（2026-12-15）。「|」で始まり「|」で終わる行の並び。一行目が見出し、二行目が区切り、三行目からが中身で、各行の一つ目の欄は行の見出しにする。
   * 表の題（caption）は、表を置いた節の見出しの字とする。横に送れる囲み（.table-wrap）は、キーボードで着けるよう tabindex="0" を持ち、題を名にした region とする。 */
  let table = [], head = null;
  const flushT = () => {
    if (!table.length) return;
    const rows = table.map((r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    if (rows.length < 3 || !rows[1].every((c) => /^:?-{3,}:?$/.test(c)) || rows.some((r) => r.length !== rows[0].length)) throw new Error('表の形が崩れている：' + table[0]);
    if (!head) throw new Error('表の前に見出しが無い：' + table[0]);
    const cap = slug(head.id + '-table', used);
    html.push(`<div class="table-wrap" role="region" tabindex="0" aria-labelledby="${cap}"><table><caption id="${cap}">${inline(head.text, lang)}</caption><thead><tr>` + rows[0].map((c) => `<th scope="col">${inline(c, lang)}</th>`).join('') + '</tr></thead><tbody>'
      + rows.slice(2).map((r) => '<tr>' + r.map((c, i) => (i ? `<td>${inline(c, lang)}</td>` : `<th scope="row">${inline(c, lang)}</th>`)).join('') + '</tr>').join('') + '</tbody></table></div>');
    table = [];
  };
  for (const line of lines) {
    let m;
    if (/^\|.*\|$/.test(line.trim())) { flushP(); flushL(); table.push(line.trim()); continue; }
    flushT();
    if (line.trim() === '{{AYUMI}}') { flushP(); flushL(); html.push(ayumiList(lang)); continue; }
    if ((m = /^\{\{FIG:([a-z0-9]+)\}\}$/.exec(line.trim()))) { flushP(); flushL(); html.push(figure(m[1], lang)); continue; }
    if (line.trim() === '{{LEGAL_MATRIX}}') { flushP(); flushL(); html.push(legalMatrix(lang)); continue; }
    if (line.trim() === '{{WORKS}}') { flushP(); flushL(); html.push(worksBlock(lang)); continue; }
    if (line.trim() === '{{OKITE_LIST}}') { flushP(); flushL(); html.push(okiteList(lang)); continue; }
    if (line.trim() === '{{OKITE}}') {
      flushP(); flushL(); closeCard();
      for (const o of OKITE) {
        const k = OKITE.indexOf(o) + 1;
        const id = `okite-${k}`; used.add(id);
        const h3 = lang === 'ja'
          ? `<h3 id="${id}"><span class="okite-no">${o.no}、</span><span class="okite-kanji">${esc(o.kanji)}</span></h3>`
          : `<h3 id="${id}"><span class="okite-no">${k}. </span><span class="okite-kanji" lang="ja">${esc(o.kanji)}</span> <span class="okite-en">${esc(o.en.head)}</span></h3>`;
        html.push(`<div class="card okite-card"><div class="plaque">${h3}<p class="okite-yomi" lang="ja">${esc(o.yomi)}</p></div>`);
        html.push(`<p class="okite-gloss">${esc(lang === 'ja' ? o.gloss : o.en.gloss)}</p>`);
        html.push(`<ul><li>${lang === 'ja' ? '由来：' + esc(o.origin) : 'Origin: ' + esc(o.en.origin)}</li></ul>`);
        html.push(`<p>${esc(lang === 'ja' ? o.link : o.en.link)}</p></div>`);
      }
      continue;
    }
    if ((m = /^(#{1,4}) (.*)$/.exec(line))) {
      flushP(); flushL();
      const level = m[1].length;
      /* 「{#名}」を見出しの末に置くと、言葉によらない決まった名で指せる（関連する著作の対応が指す）。 */
      const fixed = /^(.*?)\s*\{#([a-z0-9-]+)\}$/.exec(m[2]);
      const text = fixed ? fixed[1] : m[2];
      if (level === 1) { title = text; continue; }
      const id = fixed ? (used.add(fixed[2]), fixed[2]) : slug(text, used);
      if (level === 2) {
        closeSection();
        const vow = text === '暴力を推奨しない' || text === 'No encouragement of violence';
        html.push(`<section${vow ? ' class="vow"' : ''} aria-labelledby="${id}">`);
        inSection = true;
      }
      if (level === 3) { closeCard(); html.push('<div class="card">'); inCard = true; }
      head = { id, text };
      html.push(`<h${level} id="${id}">${inline(text, lang)}</h${level}>`);
      continue;
    }
    if ((m = /^- (.*)$/.exec(line))) { flushP(); list.push(m[1]); continue; }
    if (line.trim() === '') { flushP(); flushL(); continue; }
    flushL();
    para.push(line.trim());
  }
  flushT(); flushP(); flushL(); closeSection();
  return { title, body: html.join('\n') };
}

/* ---- 頁 ---- */
const ORCID = 'https://orcid.org/0009-0000-1406-0547';
const CSP = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";
function file(name, lang) { return name + (lang === 'en' ? '.en' : '') + '.html'; }
function href(name, lang) { return name === 'index' && lang === 'ja' ? './' : file(name, lang); }
function url(name, lang) { return ORIGIN + '/' + (name === 'index' && lang === 'ja' ? '' : file(name, lang)); }

/* はじめにの頁の二つの部品（2026-12-24）。本は md() の文から組むので、ここで組み替えても本の中身は変わらない。
 * 機械検証の範囲：「確かめたこと：」と「確かめていないこと：」の二つの並びを、二枚の札に組む。項の頭の「〜：」は札の小見出しにする。
 * 頁：頁の並びを、名と中身の二つの欄の目次にする。 */
function proofPair(html, lang) {
  const en = lang === 'en';
  const re = en ? /<p>Checked:<\/p>\n?<ul>([\s\S]*?)<\/ul>\n?<p>Not checked:<\/p>\n?<ul>([\s\S]*?)<\/ul>/ : /<p>確かめたこと：<\/p>\n?<ul>([\s\S]*?)<\/ul>\n?<p>確かめていないこと：<\/p>\n?<ul>([\s\S]*?)<\/ul>/;
  const items = (ul) => ul.replace(/<li>([\s\S]*?)<\/li>/g, (m, x) => { const k = x.search(en ? /: / : /：/); return k > 0 && k <= (en ? 40 : 16) ? '<li><b>' + x.slice(0, k) + '</b>' + x.slice(k + (en ? 2 : 1)) + '</li>' : m; });
  const col = (cls, head, ul) => '<section class="proof-col ' + cls + '"><h3>' + head + '</h3><ul>' + items(ul) + '</ul></section>';
  return html.replace(re, (m, yes, no) => '<div class="proof">' + col('proof-yes', en ? 'Checked' : '確かめたこと', yes) + col('proof-no', en ? 'Not checked' : '確かめていないこと', no) + '</div>');
}
function pageIndex(html, lang) {
  const en = lang === 'en';
  return html.replace(new RegExp('(<h2 id="[^"]*">' + (en ? 'Pages' : '頁') + '</h2>\\n?)<ul>([\\s\\S]*?)</ul>'), (m, h, ul) => h + '<ul class="index-list">'
    + ul.replace(/<li>(<a [^>]*>[^<]*<\/a>)(?:(?:：|: )([\s\S]*?))?<\/li>/g, (mm, a, d) => '<li>' + a + (d ? '<span>' + d + '</span>' : '') + '</li>') + '</ul>');
}
function page(name, lang, title, body) {
  const t = T[lang], other = t.otherLang;
  const isIndex = name === 'index';
  if (isIndex) body = pageIndex(proofPair(body, lang), lang);
  const docTitle = isIndex ? `${t.site} ―― ${t.motto}` : `${title} | ${t.site}`;
  const nav = NAV[lang].map(([n, label]) => `<li><a href="${href(n, lang)}"${n === name ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('');
  const foot = [
    `<div class="vow-foot" lang="${lang}"><p>${esc(t.vow[0])}</p><p>${esc(t.vow[1])}</p></div>`,
    `<p class="ident">${esc(t.ident[0])}<a href="${ORCID}">${esc(t.ident[1])}</a>${esc(t.ident[2])}</p>`,
    `<p>${esc(t.disclose[0])}</p>`,
    `<p>${esc(t.disclose[1])}</p>`,
    `<p>${esc(t.licence)} ${esc(t.updated)}：${UPDATED}</p>`,
    `<ul class="foot-links">${FOOT[lang].map(([n, label]) => `<li><a href="${href(n, lang)}">${esc(label)}</a></li>`).join('')}`
      + `<li><a href="${REPO}/issues/new?template=error-report.yml">${esc(t.report)}</a></li><li><a href="${REPO}">${esc(t.repo)}</a></li></ul>`,
  ].join('');
  const head = isIndex
    ? `<div class="plate"><div class="masthead"><p class="kicker">${esc(t.motto)}</p><h1>${esc(t.site)}</h1></div>${hero(lang)}</div>`
    : `<div class="title-plate">${band()}<h1>${inline(title, lang)}</h1></div>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
${GSC.map((v) => `<meta name="google-site-verification" content="${v}">\n`).join('')}<title>${esc(docTitle)}</title>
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
<link rel="alternate" type="application/atom+xml" title="${esc(t.site)}" href="feed.xml">
<meta property="og:site_name" content="${esc(t.site)}">
<meta property="og:title" content="${esc(docTitle)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${url(name, lang)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'ja' ? 'ja_JP' : 'en_US'}">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.figure)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${ORIGIN}/og.png">
${isIndex ? jsonld() : ''}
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
    .replace(/<main id="main" class="page-index">[\s\S]*<\/main>/, `<main id="main" class="page-404"><div class="title-plate">${band()}<h1>${esc(t.notfound[0])}</h1></div>\n${body}\n</main>`)
    .replace(/href="assets\//g, 'href="/assets/')
    .replace(/href="(favicon\.ico|icon-192\.png|apple-touch-icon\.png)"/g, 'href="/$1"')
    .replace(/<link rel="canonical"[^>]*>\n<link rel="alternate"[^>]*>\n<link rel="alternate"[^>]*>\n<link rel="alternate"[^>]*>\n/, '')
    .replace(/<meta property="og:url"[^>]*>\n/, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n/, '')
    .replace(/href="feed\.xml"/, 'href="/feed.xml"')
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
  }, {
    /* 本の PDF は保存させる（2026-12-15）。上の CSP（default-src 'none'）は緩めず、ブラウザの中の表示に頼らない。 */
    source: '/book/(.*)',
    headers: [{ key: 'Content-Disposition', value: 'attachment' }],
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
  fs.writeFileSync(path.join(out, 'og.png'), ogPng());
  fs.writeFileSync(path.join(out, 'feed.xml'), feed());
  fs.writeFileSync(path.join(out, INDEXNOW_KEY + '.txt'), INDEXNOW_KEY);
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  fs.writeFileSync(path.join(out, 'vercel.json'), JSON.stringify(VERCEL, null, 2) + '\n');
  fs.mkdirSync(path.join(out, 'book'), { recursive: true });
  for (const f of BOOK_FILES) {
    const from = path.join(ROOT, 'book', f);
    if (!fs.existsSync(from)) throw new Error(`本の PDF が無い：book/${f}（node tools/book.js で組む）`);
    fs.copyFileSync(from, path.join(out, 'book', f));
  }
}

if (require.main === module) build(OUT);
module.exports = { BOOK_FILES, jaWrap, mark, REPO, build, PLAN, WORKS, AYUMI, NAV, FOOT, ogPng, feed, OKITE, FIG, ICONS, markPng, markIco, PAGES, PHI, CSP, ORIGIN, UPDATED, T, md, TITLE, GSC, INDEXNOW_KEY, LASTMOD_FILE, sha256 };
