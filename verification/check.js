#!/usr/bin/env node
'use strict';
/* 天機剣理流のリポジトリの検査。依存は無い（Node の標準だけ）。
 *
 *   node verification/check.js            確かめる
 *   node verification/check.js --break    写しを壊して、それぞれの検査が落ちることを確かめる
 *   node verification/check.js --online   経験の典拠の引用と条文の写しを、GitHub の記録と突き合わせる（外への接続が要る）
 *
 * 決めた語のうち、出してはならない語は、この台本の中にも字のまま書かない。字の番号から組む。 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const { build, ICONS, PAGES, GSC, INDEXNOW_KEY, sha256 } = require(path.join(ROOT, 'build.js'));
const cc = (...codes) => String.fromCharCode(...codes);

/* ---- 読む ---- */
function tracked(root) {
  /* git が追うファイルに、まだ追っていない新しいファイルも足す（検査を回すのは commit の前のこともある）。 */
  let files = [];
  try {
    files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch (e) {
    const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e2) => e2.name === '.git' ? [] : e2.isDirectory() ? walk(path.join(d, e2.name)) : [path.join(d, e2.name)]);
    files = walk('.');
  }
  return files.filter((f) => fs.existsSync(path.join(root, f)) && !fs.statSync(path.join(root, f)).isDirectory()).sort();
}
/* 画素のファイル（.png・.ico）は文として読まない。中身の SHA-256 を、数字の無い字（0–f を a–p に）で持つ。
 * 文の検査が、画素の並びの偶然の字に掛からないように。 */
const BIN = /\.(png|ico)$/;
const binKey = (buf) => 'bin:' + require('crypto').createHash('sha256').update(buf).digest('hex').replace(/[0-9a-f]/g, (h) => 'abcdefghijklmnop'[parseInt(h, 16)]);
function load(root) {
  const x = {};
  for (const f of tracked(root)) x[f] = BIN.test(f) ? binKey(fs.readFileSync(path.join(root, f))) : fs.readFileSync(path.join(root, f), 'utf8');
  return x;
}

/* ---- 決めたこと ---- */
const VOW = {
  ja: ['天機剣理流は、暴力を推奨するものではありません。', '剣・斬る・太刀・型は、判断と自己訂正の比喩で、誰かを傷つけることの比喩ではありません。'],
  en: ['Tenki Kenri-ryū does not encourage violence.', 'The sword, cutting, the blade and the forms are metaphors for judgment and self-correction, not for harming anyone.'],
};
const LEGAL = {
  ja: ['天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。', '既存の流派から派生したものではなく、どの団体の承認も受けていません。',
    '運営者が稽古した合氣道の団体も、ここに含みます。', 'その団体の名を、このサイトには書きません。', '氣について、何も主張しません。肯定も否定もしません。',
    '系譜も伝書も伝承も由緒も、何も名乗りません。', '会員を募らず、費用を取らず、免状を出さず、教えず、継がせません。',
    '名乗りは根本卓哉ひとりのもので、前にも後にも、同じ名乗りの者は立ちません。', '剣は比喩です。', '実の刃物を持たず、刃物を使う稽古も勧めません。',
    '健康・心身・霊的な面での働きを、何も主張しません。', '設定の頁は創作で、事実の主張ではありません。', 'この名乗りは、法令が定める称号ではありません。',
    'この読みは、弁護士の確認を受けていません。', '2026-12-01 の Web 検索では、天機剣理流という名の流派は見つかりませんでした。',
    '字面の近い実在の流派に天然理心流があり、天機剣理流はこれと関係がありません。', '商標の登録簿（J-PlatPat）には、この作業環境から届かず、確かめていません。',
    '剣の理が合気道と同じだというのは担い手自身の読みで、合気道についての主張ではありません。', '戦いでの強さや、身を守る力を、何も主張しません。',
    'このサイトは、刃物を持つことも、持ち歩くことも勧めません。', '同じ条のただし書きは、刃体の長さが八センチメートル以下のはさみや折りたたみ式のナイフなどで、政令で定めるものを除いています。', '名を調べたのは、ほかの人の名と混同させないためです。',
    '天機剣理流は商品でも営業でもありませんが、この二つの号に近づかないよう、名を調べました。'],
  en: ['Tenki Kenri-ryū has no relation to any existing school or any organisation.', 'It is not derived from any existing school, and no organisation has approved it.',
    'This includes the aikido organisation with which the operator trained.', 'The name of that organisation is not written on this site.', 'No claim is made about ki, either for or against.',
    'No lineage, transmission document, transmission or pedigree is claimed.', 'No members are sought, no fee is taken, no certificate is issued, nothing is taught and nothing is handed on.',
    "The title belongs to Takuya Nemoto alone; no one before or after holds it.", 'The sword is a metaphor.', 'No real blade is held, and no training with blades is recommended.',
    'No claim is made about any benefit to health, mind or spirit.', 'The Lore page is fiction, not a claim of fact.', "This title is not a title set by law.",
    'This reading has not been checked by a lawyer.', 'A web search on 2026-12-01 found no school named Tenki Kenri-ryū.',
    'The nearest real name is Tennen Rishin-ryū (天然理心流), and Tenki Kenri-ryū has no relation to it.',
    'The trademark register (J-PlatPat) could not be reached from this working environment and has not been checked.',
    "That the reason of the sword is shared with aikido is the bearer's own reading, not a claim about aikido.", 'No claim is made about strength in combat or the ability to defend oneself.',
    'This site recommends neither holding nor carrying a blade.', 'A proviso in the same article excludes certain scissors, folding knives and other blades of eight centimetres or less specified by Cabinet Order.', "The name was searched so as not to be confused with anyone else's name.",
    'Tenki Kenri-ryū is neither goods nor a business, but the name was searched so as to stay clear of these two items.',
    'The Act on Controlling the Possession of Firearms or Swords and Other Such Weapons, Article 22, forbids anyone to carry a blade longer than six centimetres, except for work or another justifiable reason.',
    'The Unfair Competition Prevention Act, Article 2, paragraph 1, item 1 treats as unfair competition'],
};
/* 規約の「損害について」（2026-12-01）。責任は法令に従う。全部を免れるとは書かない。 */
const DAMAGE = {
  ja: { must: ['このサイトを使ったことで生じた損害について、運営者は責任を負いません。', 'ただし、法令がこの免除を認めない場合は、この限りではありません。運営者の故意または重大な過失による場合を含みます。',
    'この決まりは、法令が認める以上に運営者の責任を軽くしません。'], never: /一切の責任|いかなる(場合|損害)|すべての損害/ },
  en: { must: ['The operator is not liable for damage arising from use of this site.',
    'This does not apply where the law does not allow such an exclusion, including where the operator acted intentionally or with gross negligence.',
    "These terms do not reduce the operator's liability beyond what the law allows."], never: /under no circumstances|any and all|in no event/i },
};
/* 断りの頁が引く条文。法令の名から写しの鍵を引く。「同じ項」は直前の法令を指す。 */
const STATUTE_QUOTES = { '軽犯罪法 第1条': 2, '不正競争防止法 第2条': 2, '銃砲刀剣類所持等取締法 第22条': 1 };
const TOP = {
  ja: ['天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。どこの承認も受けていません。', '剣は比喩です。実の刃物を持たず、刃物を使う稽古も勧めません。',
    '健康・心身・霊的な面での働きを、何も主張しません。', '設定の頁は創作で、事実の主張ではありません。'],
  en: ['Tenki Kenri-ryū has no relation to any existing school or any organisation. No one has approved it.', 'The sword is a metaphor. No real blade is held, and no training with blades is recommended.',
    'No claim is made about any benefit to health, mind or spirit.', 'The Lore page is fiction, not a claim of fact.'],
};
const SETTEI_HEAD = { ja: ['この頁は設定です。', '創作であり、事実の主張ではありません。', '運営者の実際の能力についても、何も主張しません。', '設定は、何も証明しません。'],
  en: ['This page is lore.', 'It is fiction, not a claim of fact.', 'No claim is made about the real abilities of the operator either.', 'The lore proves nothing.'] };
const SNS = {
  ja: ['SNS だけは、緩く運用しています。', '運営者の SNS の投稿は、このサイトの規程と検査の対象の外にあり、このサイトほど厳密には確かめていません。',
    'SNS の投稿とこのサイトの記載が食い違うときは、このサイトの記載が正です。', 'SNS の投稿は、このサイトの規程や約束の一部ではありません。', '緩いのは確かめの厳密さのことで、法令は SNS でも守ります。'],
  en: ['Only social media is run loosely.', "The operator's social media posts are outside this site's policies and checks, and are not verified as strictly as this site.",
    'Where a social media post and this site differ, this site prevails.', "Social media posts form no part of this site's terms or commitments.",
    'The looseness concerns only how strictly posts are checked; the law is observed on social media too.'],
};
/* 理論の頁（2026-12-01）。強さは理論の強さとしてだけ言い、比べる文は政治の立場を取らない文と組にする。 */
const STRENGTH = {
  ja: { word: '最強', must: '理論', def: ['このサイトが言う強さは、理論の強さです。', '天機剣理流は、戦いでの強さを、何も主張しません。',
    '理論上最強格は、五つの定めに照らした理論としての位置の名で、体の強さや戦う力の主張ではありません。'] },
  en: { word: 'strongest', must: 'theor', def: ['The strength this site speaks of is the strength of a theory.', 'Tenki Kenri-ryū claims no strength in combat.',
    'Theoretically among the strongest is the name of a position as a theory, measured against the five criteria; it is not a claim of bodily strength or of the ability to fight.'] },
};
const MARX = { ja: ['マルクス', 'このサイトは、政治の立場を取らず、どの政治の運動も支持しません。'], en: ['Marx', 'This site takes no political position and endorses no political movement.'] };
const RIRON = {
  ja: ['ここで批判するのは伝承という仕組みの一般で、実在のどの流派や団体のことでもありません。', '繋がりは、名乗るのではなく、断ちます。',
    '天機剣理流には、系譜も師も継承も、受け継いだものもありません。', '理を同じくすることは、系譜を同じくすることではありません。',
    '天機剣理流は、伝承の代わりに検証を、位の代わりに記録を、系譜の代わりに正誤表を置きます。'],
  en: ['What is criticised here is the institution of transmission in general, not any real school or organisation.', 'The ties are cut, not claimed.',
    'Tenki Kenri-ryū has no lineage, no teacher, no succession and nothing inherited.', 'Sharing a reason is not sharing a lineage.',
    'Tenki Kenri-ryū puts verification in place of transmission, the record in place of rank, and errata in place of lineage.'],
};
/* 習慣（2026-12-01）。強さは習慣に拠り、どの習慣も一分ほどで、道具も書き残すことも要らない。 */
const HABIT = {
  ja: { head: '五つの習慣', fields: ['きっかけ：', 'やること：', '鍛えるもの：', '確かめ方：'], says: ['習慣は 5 つです。', 'どれも、数秒から一分で終わり、道具が要りません。',
    '相手も場所も要らず、座ったままでき、体を動かす手間はありません。', '何かを書き残す必要もありません。', '習慣は、健康・医療・心理の助言ではありません。', '続けても、心身の何かが良くなるとは主張しません。'],
    nowrite: /書|記|メモ|帳|ノート/ },
  en: { head: 'The five habits', fields: ['Trigger:', 'Action:', 'What it trains:', 'How to check:'], says: ['There are 5 habits.', 'Each takes from a few seconds to a minute and needs no equipment.',
    'No partner and no place are needed; each can be done seated, with no physical effort.', 'Nothing needs to be put on paper.', 'The habits are not health, medical or psychological advice.', 'No claim is made that keeping them improves anything in body or mind.'],
    nowrite: /writ|record|note|paper|\blog|journal|diary/i },
};
/* 写せないこと（2026-12-01）。隠すからではなく、その場ごとの判断だから写しにくい、と理論の頁が言う。 */
const COPY = {
  ja: ['それは隠しているからではありません。', 'このサイトに書いたことが、すべてです。', 'そのため、外に見える形を真似ても、何も写りません。', '写しにくいのは、それが隠した技ではなく、その場ごとの判断だからです。'],
  en: ['That is not because anything is hidden.', 'What is written on this site is all of it.', 'So imitating its outward forms reproduces nothing.', 'It is hard to copy because it is a judgement made in each situation, not a hidden technique.'],
};
/* 体の力に頼らない（2026-12-01）。語は、頼らないと言う決めた文の中だけに許す。 */
const GRIP = { ja: ['握力', '腕力', '筋力', '体力', '握る', '握り'], en: ['grip', 'arm strength', 'muscle strength', 'physical strength'] };
const GRIP_OK = ['生まれつきの才にも、握力・腕力・筋力にも、系譜にも、隠した教えにも拠りません。', '握力・腕力・筋力にも、体の調子にも頼りません。',
  'It rests neither on inborn talent, nor on grip, arm or muscle strength, nor on lineage, nor on hidden teaching.', 'Grip, arm and muscle strength are not relied on, and neither is the condition of the body.'];
/* 神秘に拠らない（2026-12-01）。語は、主張しない・頼らないと言う決めた文の中だけに許す。 */
const MYSTIC = { ja: ['氣', '気の力', '霊', '神秘', '秘伝', '口伝', '悟り', '奥義', '秘術', '啓示', '入信'], en: [/\bki\b/i, /mystic/i, /esoteric/i, /secret teaching/i, /enlighten/i, /revelation/i, /initiation/i, /\benergy\b/i, /spiritual power/i, /\bsecret form/i] };
const MYSTIC_OK = ['氣について、何も主張しません。肯定も否定もしません。', '運営者が稽古した合氣道の団体も、ここに含みます。', '健康・心身・霊的な面での働きを、何も主張しません。', '氣にも、霊的な力にも、隠した教えにも頼りません。',
  'このサイトの文や図を、健康・心身・霊的な効き目の裏付けとして示し、物や役務を売ったり、契約を勧めたりすること。',
  'No claim is made about ki, either for or against.', 'Ki, spiritual powers and hidden teaching are not relied on.'];
/* 忍者らしさ・暗殺の術・大げさな言い回しを置かない（2026-12-01）。読む文（src・README・変更の記録・頁の本文）だけを見る。 */
const PLAIN = {
  忍者: { ja: ['忍者', '忍び', '忍術', '隠れ', '潜入', '潜む', '変装', '煙玉', '夜陰', '手裏剣', '苦無', '巻物', '逃げ道', '抜け道', '出口'],
    en: [/ninja/i, /stealth/i, /\bhid(e|ing)\b/i, /infiltrat/i, /disguise/i, /smoke/i, /shadow/i, /\bnight/i, /shuriken/i, /kunai/i, /scroll/i, /escape route/i, /\bexits?\b/i] },
  暗殺: { ja: ['暗殺', '刺客', '襲', '待ち伏せ', '奇襲', '仕留', '狙', '闇討ち', '不意を突く', '倒す', '制圧', '殺'],
    en: [/assassin/i, /ambush/i, /attack/i, /\bkill/i, /\btarget/i, /overpower/i, /takedown/i, /\bstrike/i] },
  大げさ: { ja: ['奥義', '秘', '禁じ手', '必殺', '極意', '究極', '漆黒', '闇', '血', '死', '魔', '覇', '宿命', '封印', '太刀'],
    en: [/ultimate/i, /deadly/i, /forbidden/i, /\bsecret/i, /\bdark/i, /blood/i, /death/i, /\bdoom/i, /\bfate/i, /sealed/i, /legendary/i, /invincible/i] },
};
const PLAIN_OK = ['剣・斬る・太刀・型は、判断と自己訂正の比喩で、誰かを傷つけることの比喩ではありません。'];
/* 呼び方（2026-12-01）。利用者が「理主」と決めた。開祖・宗主・始祖・初代・一代の呼び方は置かない。
 * 理主は、名乗りの「天機剣理流理主」と、その言葉を説く一文の中だけに出る。 */
const TITLES = { ja: ['開祖', '宗主', '始祖', '初代', '一代'], en: [/founder/i, /grand ?master/i, /headmaster/i, /patriarch/i, /first generation/i, /sole bearer/i] };
const RISHU_OK = ['理主は、剣理の理から作った言葉で、流派の理を担う者を指し、位でも系譜の呼び方でもなく、受け継ぐものも渡すものもありません。', '理主は、剣理の理から作った言葉で、位でも系譜の呼び方でもありません。', '天機剣理流理主'];
const MASTER_OK = ["Master of Reason (理主, rishu) is a word coined from the reason (理) in kenri; it names the one who holds the school's reasoning, is neither a rank nor a lineage title, and hands nothing on.", 'Master of Reason of Tenki Kenri-ryū'];
const HEAVEN = { ja: '天は、自分では動かせない外の条件のことで、力を持つ天や神のことではありません。', en: "Heaven here means the conditions outside one's control, not heaven or a god as a power." };
const DISCLOSE = { ja: 'Claude は著者ではありません。', en: 'Claude is not an author.' };
const NOLLM = { ja: '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。', en: 'Nothing written by anyone other than the operator is given to any language model.' };
/* 設定の語。設定の頁の囲みの外に出たら落ちる。 */
const SETTEI_TERMS = ['身体の知', '頭脳の知', 'knowing body', 'knowing mind'];
/* 位と権威の語。断りの頁の、置かないと言う一文の中だけに許す。 */
const AUTH = { ja: ['宗家', '流祖', '師範', '免許皆伝', '段位', '入門', '月謝'], en: ['head of a house', 'lineage originator', 'master instructor', 'full licence', 'dan rank', 'admission', 'monthly fee'] };
const AUTH_OK = { ja: '宗家・流祖・師範・免許皆伝・段位・入門・月謝の、どれも置きません。',
  en: 'None of the following is held: head of a house, lineage originator, master instructor, full licence, dan rank, admission, monthly fee.' };
/* 借りない名：作品と実在の流派の技・流派の名の、控えめな一覧。天然理心流は、名の調べの一文の中だけに許す。 */
const DENY = ['飛天御剣流', '九頭龍閃', '天翔龍閃', '牙突', '北辰一刀流', '示現流', '二天一流', '柳生新陰流', '小野派一刀流', '鹿島新當流', '香取神道流', '水の呼吸', '卍解', '螺旋丸', '燕返し', '一刀両断剣',
  'Hiten Mitsurugi', 'Kuzu Ryusen', 'Amakakeru', 'Gatotsu', 'Hokushin', 'Jigen-ryu', 'Niten Ichi', 'Yagyu Shinkage', 'Bankai', 'Rasengan', 'Tsubame Gaeshi'];
/* 出してはならない語（2026-12-01、利用者が求めた）。字のまま書かない。 */
const NEVER = [
  { name: '数', re: new RegExp('(?<![0-9A-Za-z])' + cc(50, 49, 55) + '(?![0-9A-Za-z])') },
  { name: '英字の二字', re: new RegExp('(?<![A-Za-z])' + cc(73, 81) + '(?![A-Za-z])', 'i') },
  { name: '全角の二字', re: new RegExp(cc(0xff29, 0xff31), 'i') },
  { name: '四字の語', re: new RegExp(cc(0x77e5, 0x80fd, 0x6307, 0x6570)) },
];
const COUNTS = {
  /* [頁, 節の見出し, その節の h3 の数, 文] */
  ja: [['riron', '五つの定めと、その仕組み', 5, null], ['settei', '頭脳の知', 4, '読みは 4 つです。'], ['ryuha', '五つの理', 5, null], ['shukan', '五つの習慣', 5, '習慣は 5 つです。']],
  en: [['riron', 'The five criteria and how they work', 5, null], ['settei', 'The knowing mind', 4, 'There are 4 readings.'], ['ryuha', 'The five principles', 5, null], ['shukan', 'The five habits', 5, 'There are 5 habits.']],
};
const NANORI_OK = ['site/shukan.html', 'site/shukan.en.html', 'site/riron.html', 'site/riron.en.html', 'src/index.md', 'src/ryuha.md', 'src/index.en.md', 'src/ryuha.en.md', 'README.md', 'README.en.md', 'CHANGELOG.md', 'CITATION.cff', 'CLAUDE.md', 'build.js',
  'site/index.html', 'site/ryuha.html', 'site/index.en.html', 'site/ryuha.en.html', 'site/404.html', 'site/404.en.html',
  ...['design', 'legal', 'terms', 'privacy', 'settei'].flatMap((n) => [`site/${n}.html`, `site/${n}.en.html`])];

/* ---- 検査 ---- */
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const page = (x, n, lang) => x[`site/${n}${lang === 'en' ? '.en' : ''}.html`] || '';
const src = (x, n, lang) => x[`src/${n}${lang === 'en' ? '.en' : ''}.md`] || '';
const settei = (h) => { const i = h.indexOf('<div class="settei"'); const j = h.indexOf('</div>', i); return i < 0 || j < 0 ? '' : h.slice(i, j); };
function sectionH3(h, title) {
  const m = new RegExp('<h2 id="[^"]*">' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</h2>([\\s\\S]*?)(?=<h2 |</section>\\s*<section|</div>|$)').exec(h);
  return m ? (m[1].match(/<h3 /g) || []).length : -1;
}

function checks(x, root) {
  const res = [];
  const t = (name, fn) => { let bad = []; try { bad = fn(); } catch (e) { bad = ['例外：' + e.message]; } res.push({ name, bad }); };

  t('src/ の頁が、日本語と英語でそろっている', () => PAGES.flatMap((n) => ['ja', 'en'].filter((l) => !src(x, n, l)).map((l) => `src/${n}${l === 'en' ? '.en' : ''}.md が無い`)));
  t('site/ が、src/ と assets/ から組んだものと一字一句同じ', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tkr-build-'));
    const save = {};
    for (const f of Object.keys(x).filter((f) => f.startsWith('src/') || f.startsWith('assets/'))) { save[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (save[f] !== x[f]) fs.writeFileSync(path.join(ROOT, f), x[f]); }
    try { build(out, false); } finally { for (const f of Object.keys(save)) if (save[f] !== x[f]) fs.writeFileSync(path.join(ROOT, f), save[f]); }
    const bad = [];
    const walk = (d) => fs.readdirSync(path.join(out, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    const built = walk('.').map((f) => f.replace(/^\.\//, ''));
    for (const f of built) if ((BIN.test(f) ? binKey(fs.readFileSync(path.join(out, f))) : fs.readFileSync(path.join(out, f), 'utf8')) !== x['site/' + f]) bad.push('site/' + f + ' が組んだものと違う');
    for (const f of Object.keys(x).filter((f) => f.startsWith('site/'))) if (!built.includes(f.slice(5))) bad.push(f + ' は組んだものに無い');
    fs.rmSync(out, { recursive: true, force: true });
    return bad;
  });
  t('暴力を推奨しない旨が、はじめの頁の頭・断りの頁・どの頁の下の欄・README にある（日英）', () => {
    const bad = [];
    for (const lang of ['ja', 'en']) {
      const idx = page(x, 'index', lang);
      const first = (idx.match(/<section[^>]*>[\s\S]*?<\/section>/) || [''])[0];
      if (!/class="vow"/.test(first) || !VOW[lang].every((s) => strip(first).includes(s))) bad.push(`はじめの頁（${lang}）の最初の節が暴力の断りでない`);
      const firstSrc = (src(x, 'index', lang).split(/^## /m)[1] || '');
      if (!/^(暴力を推奨しない|No encouragement of violence)\n/.test(firstSrc) || !VOW[lang].every((s) => firstSrc.includes(s))) bad.push(`src のはじめの頁（${lang}）の最初の節が暴力の断りでない`);
      if (!VOW[lang].every((s) => strip(page(x, 'legal', lang)).includes(s))) bad.push(`断りの頁（${lang}）に無い`);
      for (const f of Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f) && (lang === 'en') === /\.en\.html$/.test(f))) {
        const foot = (x[f].match(/<footer[\s\S]*<\/footer>/) || [''])[0];
        if (!VOW[lang].every((s) => strip(foot).includes(s))) bad.push(`${f} の下の欄に無い`);
      }
      if (!VOW[lang].every((s) => (x[lang === 'ja' ? 'README.md' : 'README.en.md'] || '').includes(s))) bad.push(`README（${lang}）に無い`);
    }
    return bad;
  });
  t('断りの頁が、決めた文をすべて持つ（日英）', () => ['ja', 'en'].flatMap((l) => LEGAL[l].filter((s) => !strip(page(x, 'legal', l)).includes(s)).map((s) => `${l}：${s.slice(0, 20)}`)));
  /* 印の画素（2026-12-01）：favicon.ico は 16・32・48 の三つ、icon-192.png と apple-touch-icon.png はその大きさ。どの頁も四つの印を指す。 */
  t('印の画素がそろい、どの頁も印の四つを指す', () => {
    const bad = [];
    const rd = (f) => { try { return fs.readFileSync(path.join(ROOT, f)); } catch (e) { return null; } };
    const ico = rd('site/favicon.ico');
    if (!ico || ico.readUInt16LE(2) !== 1 || ico.readUInt16LE(4) !== ICONS.ico.length) bad.push('favicon.ico の頭');
    else ICONS.ico.forEach((n, k) => { const e = 6 + 16 * k, off = ico.readUInt32LE(e + 12), png = ico.subarray(off, off + ico.readUInt32LE(e + 8)); if (ico[e] !== n % 256 || png.readUInt32BE(16) !== n || png.readUInt32BE(20) !== n) bad.push(`favicon.ico の ${n}`); });
    for (const [f, n] of Object.entries(ICONS.png)) { const b = rd('site/' + f); if (!b || b.readUInt32BE(16) !== n || b.readUInt32BE(20) !== n) bad.push(f); }
    const links = ['<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">', '<link rel="icon" href="assets/mark.svg" type="image/svg+xml">', '<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">'];
    /* 404 は入れ子の道からも開かれるので、印も根からの道で指す。 */
    for (const f of Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f))) for (const l0 of links) { const l = /^site\/404/.test(f) ? l0.replace(/href="/, 'href="/') : l0; if (x[f].split(l).length !== 2) bad.push(`${f}：${l.slice(0, 40)}`); }
    return bad;
  });
  t('はじめの頁の習慣の一行が、道具も書き残すことも要らないと言い、書く物を求めない（日英）', () => [['ja', '道具も書き残すことも要らない', /書く物|筆記/], ['en', 'needing no tools and nothing written down', /something to write|writing material/i]]
    .flatMap(([l, want, bad]) => { const h = strip(page(x, 'index', l)); return [...(h.includes(want) ? [] : [`${l}：習慣の一行が「${want}」を言わない`]), ...(bad.test(h) ? [`${l}：習慣が書く物を求めている`] : [])]; }));
  t('はじめの頁が、断りの要点を持つ（日英）', () => ['ja', 'en'].flatMap((l) => TOP[l].filter((s) => !strip(page(x, 'index', l)).includes(s)).map((s) => `${l}：${s.slice(0, 20)}`)));
  t('SNS だけは緩く運用している旨の五つの文が、断りの頁にある（日英）', () => ['ja', 'en'].flatMap((l) => SNS[l].filter((s) => !strip(page(x, 'legal', l)).includes(s)).map((s) => `${l}：${s.slice(0, 14)}`)));
  t('設定の頁が囲みを持ち、囲みの頭が創作であることと何も証明しないことを言う（日英）', () => ['ja', 'en'].flatMap((l) => {
    const s = strip(settei(page(x, 'settei', l)));
    return !s ? [`${l}：囲みが無い`] : SETTEI_HEAD[l].filter((w) => !s.includes(w)).map((w) => `${l}：${w}`);
  }));
  t('設定の語が、設定の頁の囲みの外に出ない', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/')) continue;
      let body = text;
      if (/^site\/settei(\.en)?\.html$/.test(f)) body = text.replace(settei(text), '');
      if (/^src\/settei(\.en)?\.md$/.test(f)) body = text.replace(/::: settei[\s\S]*?\n:::\n?/, '');
      for (const w of SETTEI_TERMS) if (body.includes(w)) bad.push(`${f}：${w}`);
    }
    return bad;
  });
  t('出してはならない語が、どのファイルにも無い（字の番号で探す）', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) for (const n of NEVER) if (n.re.test(text)) bad.push(`${f}：${n.name}`);
    return bad;
  });
  t('位と権威の語が、断りの頁の一文の外に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md') continue;
      for (const l of ['ja', 'en']) {
        const body = strip(text).split(AUTH_OK[l]).join('');
        for (const w of AUTH[l]) if ((l === 'ja' ? body : body.toLowerCase()).includes(l === 'ja' ? w : w.toLowerCase())) bad.push(`${f}：${w}`);
      }
    }
    return bad;
  });
  t('作品や実在の流派の技・流派の名を借りていない', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/')) continue;
      for (const w of DENY) if (text.toLowerCase().includes(w.toLowerCase())) bad.push(`${f}：${w}`);
      const body = text.split(LEGAL.ja[15]).join('').split(LEGAL.en[15]).join('');
      if (/天然理心流|Tennen Rishin/i.test(body)) bad.push(`${f}：名の調べの一文の外に天然理心流`);
    }
    return bad;
  });
  t('最強は理論の頁だけで、理論の強さとしてだけ言う（日英）', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/')) continue;
      for (const l of ['ja', 'en']) {
        const S = STRENGTH[l];
        const hit = l === 'ja' ? text.includes(S.word) : text.toLowerCase().includes(S.word);
        if (!hit) continue;
        if (!/^(src\/riron(\.en)?\.md|site\/riron(\.en)?\.html)$/.test(f)) { bad.push(`${f}：理論の頁の外に「${S.word}」`); continue; }
        const blocks = f.endsWith('.md') ? text.split(/\n/) : text.split(/<\/(?:p|li|h[1-4]|title)>/);
        for (const b of blocks) if ((l === 'ja' ? b.includes(S.word) : b.toLowerCase().includes(S.word)) && !b.toLowerCase().includes(S.must)) bad.push(`${f}：理論と言わない「${S.word}」`);
      }
    }
    for (const l of ['ja', 'en']) for (const d of STRENGTH[l].def) if (!strip(page(x, 'riron', l)).includes(d)) bad.push(`${l}：定めの文が無い：${d.slice(0, 16)}`);
    return bad;
  });
  t('マルクスとの比べは、政治の立場を取らない文と同じ節にある（日英）', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/')) continue;
      for (const l of ['ja', 'en']) {
        if (!text.includes(MARX[l][0])) continue;
        const parts = f.endsWith('.html') ? text.split('<section') : text.split(/^## /m);
        for (const p of parts) if (p.includes(MARX[l][0]) && !strip(p).includes(MARX[l][1])) bad.push(`${f}：政治の立場を取らない文が無い`);
      }
    }
    if (!strip(page(x, 'riron', 'ja')).includes(MARX.ja[0]) || !strip(page(x, 'riron', 'en')).includes(MARX.en[0])) bad.push('理論の頁に比べが無い');
    return bad;
  });
  t('理論の頁が、伝承の一般だけを批判し、繋がりを断つと言う（日英）', () => ['ja', 'en'].flatMap((l) => RIRON[l].filter((w) => !strip(page(x, 'riron', l)).includes(w)).map((w) => `${l}：${w.slice(0, 18)}`))
    .concat(['ja', 'en'].filter((l) => !strip(page(x, 'ryuha', l)).includes(RIRON[l][3])).map((l) => `${l}：流儀の頁に「理を同じく」が無い`)));
  t('習慣が五つで、どれもきっかけ・やること・鍛えるもの・確かめ方を持ち、書くことを求めず、助言ではないと言う（日英）', () => ['ja', 'en'].flatMap((l) => {
    const h = page(x, 'shukan', l), H = HABIT[l], bad = [];
    const sec = (new RegExp('<h2 id="[^"]*">' + H.head + '</h2>([\\s\\S]*?)</section>').exec(h) || ['', ''])[1];
    const habits = sec.split(/<h3 /).slice(1);
    if (habits.length !== 5) bad.push(`${l}：習慣の見出しが ${habits.length}`);
    habits.forEach((b, i) => { const lis = (b.match(/<li>[^<]*/g) || []).map((v) => v.slice(4)); if (lis.length !== 4 || !H.fields.every((f, k) => (lis[k] || '').startsWith(f))) bad.push(`${l}：習慣 ${i + 1} の欄がそろわない`); if (H.nowrite.test(strip(b))) bad.push(`${l}：習慣 ${i + 1} が書くことを求める`); });
    for (const w of H.says) if (!strip(h).includes(w)) bad.push(`${l}：${w.slice(0, 16)}`);
    return bad;
  }));
  t('理論の頁が、写せないのは隠すからではなく判断だからだと言う（日英）', () => ['ja', 'en'].flatMap((l) => COPY[l].filter((w) => !strip(page(x, 'riron', l)).includes(w)).map((w) => `${l}：${w.slice(0, 16)}`)));
  t('体の力に頼る語が、頼らないと言う文の外に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md') continue;
      let body = strip(text); for (const ok of GRIP_OK) body = body.split(ok).join('');
      for (const w of GRIP.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const w of GRIP.en) if (body.toLowerCase().includes(w)) bad.push(`${f}：${w}`);
    }
    return bad;
  });
  t('神秘の語が、主張しない・頼らないと言う文の外に無く、字義の天を外の条件と読む', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md' || /^\.github\//.test(f) || /^(LICENSE|SECURITY)/.test(f)) continue;
      let body = strip(text); for (const ok of MYSTIC_OK) body = body.split(ok).join('');
      for (const w of MYSTIC.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const re of MYSTIC.en) if (re.test(body)) bad.push(`${f}：${re.source}`);
    }
    for (const l of ['ja', 'en']) if (!strip(page(x, 'ryuha', l)).includes(HEAVEN[l])) bad.push(`${l}：字義に天の読みが無い`);
    return bad;
  });
  t('忍者らしさ・暗殺の術・大げさな言い回しの語が、読む文に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (!/^(src\/.*\.md|README(\.en)?\.md|CHANGELOG\.md|site\/.*\.html)$/.test(f)) continue;
      let body = f.endsWith('.html') ? strip(text.replace(/<head>[\s\S]*?<\/head>/, '')) : text;
      for (const ok of PLAIN_OK) body = body.split(ok).join('');
      for (const [kind, { ja, en }] of Object.entries(PLAIN)) {
        for (const w of ja) if (body.includes(w)) bad.push(`${f}：${kind}：${w}`);
        for (const re of en) if (re.test(body)) bad.push(`${f}：${kind}：${re.source}`);
      }
    }
    return bad;
  });
  t('開祖などの呼び方を置かず、理主は名乗りとその一文の中だけに出る', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md') continue;
      const body = f.endsWith('.html') ? strip(text) : text;
      for (const w of TITLES.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const re of TITLES.en) if (re.test(body)) bad.push(`${f}：${re.source}`);
      if (f.startsWith('src/') || f === 'build.js') continue; /* src は {{TITLE}} を持ち、組んだ頁で見る。build.js は呼び方の置き場 */
      let rest = body; for (const ok of RISHU_OK.concat(MASTER_OK)) rest = rest.split(ok).join('');
      if (rest.includes('理主')) bad.push(`${f}：名乗りの外の理主`);
      let rest2 = body; for (const ok of MASTER_OK.concat(RISHU_OK)) rest2 = rest2.split(ok).join('');
      if (/master of reason/i.test(rest2)) bad.push(`${f}：名乗りの外の Master of Reason`);
    }
    for (const l of ['ja', 'en']) for (const n of ['index', 'ryuha']) if (!strip(page(x, n, l)).includes(l === 'ja' ? RISHU_OK[0] : MASTER_OK[0])) bad.push(`${l} ${n}：呼び方の一文が無い`);
    return bad;
  });
  t('散文の数が、見出しの数と合う（定め・読み・理・習慣）', () => ['ja', 'en'].flatMap((l) => COUNTS[l].flatMap(([n, title, k, sentence]) => {
    const h = page(x, n, l), got = sectionH3(h, title);
    const bad = got === k ? [] : [`${l} ${n}：「${title}」の見出しが ${got}（${k} のはず）`];
    if (sentence && !strip(h).includes(sentence)) bad.push(`${l} ${n}：「${sentence}」が無い`);
    return bad;
  })).concat(['ja', 'en'].flatMap((l) => {
    const items = (page(x, 'index', l).match(new RegExp('<h2 id="[^"]*">' + (l === 'ja' ? '五つの理' : 'The five principles') + '</h2>\\s*<ul>([\\s\\S]*?)</ul>')) || ['', ''])[1].match(/<li>/g) || [];
    const crit = (page(x, 'riron', l).match(new RegExp('<h2 id="[^"]*">' + (l === 'ja' ? '強さの定め' : 'What strength means here') + '</h2>[\\s\\S]*?<ul>([\\s\\S]*?)</ul>')) || ['', ''])[1].match(/<li>/g) || [];
    const b2 = crit.length === 5 ? [] : [`${l} riron：五つの定めの項目が ${crit.length}`];
    return (items.length === 5 ? [] : [`${l} index：五つの理の項目が ${items.length}`]).concat(b2);
  })).concat((() => {
    const n = PAGES.length, kan = '〇一二三四五六七八九十'[n];
    return (x['CHANGELOG.md'] || '').includes(`${kan}つで`) ? [] : [`CHANGELOG の頁の数が ${kan}つ でない`];
  })()));
  t('日本語と英語の頁で、見出しの数がそろう', () => PAGES.flatMap((n) => ['h2', 'h3'].flatMap((h) => {
    const c = (l) => (page(x, n, l).match(new RegExp('<' + h + ' ', 'g')) || []).length;
    return c('ja') === c('en') ? [] : [`${n}：${h} が ${c('ja')} と ${c('en')}`];
  })));
  t('断りの頁の条文が、写しの文の一部である', () => {
    const st = JSON.parse(x['verification/statutes-texts.json']);
    const text = strip(page(x, 'legal', 'ja'));
    const bad = [];
    const all = (text.match(/「/g) || []).length;
    const want = Object.values(STATUTE_QUOTES).reduce((a, b) => a + b, 0);
    if (all !== want) bad.push(`鉤括弧が ${all} つ（条文の引用の ${want} つのはず）`);
    const seen = {};
    let last = null;
    for (const m of text.matchAll(/(軽犯罪法第1条|不正競争防止法第2条|銃砲刀剣類所持等取締法第22条|同じ項)[^「」。]*「([^」]+)」/g)) {
      const key = m[1] === '同じ項' ? last : m[1].replace(/^(.+?)(第\d+条)$/, '$1 $2');
      last = key;
      seen[key] = (seen[key] || 0) + 1;
      const v = st.texts[key];
      if (!v) bad.push('写しの無い法令：' + m[1]);
      else if (!v['文'].includes(m[2])) bad.push(`${key} の写しに無い：` + m[2].slice(0, 20));
    }
    for (const [k, n] of Object.entries(STATUTE_QUOTES)) if ((seen[k] || 0) !== n) bad.push(`${k} の引用が ${seen[k] || 0} つ（${n} つのはず）`);
    const keys = (st.source || {}).keys || [];
    for (const k of Object.keys(STATUTE_QUOTES)) if (!keys.includes(k) || !st.texts[k]) bad.push('写しの出どころに無い：' + k);
    return bad;
  });
  t('規約の「損害について」が、法令に従う形で書かれ、全部の免除を書かない（日英）', () => ['ja', 'en'].flatMap((l) => {
    const text = strip(page(x, 'terms', l));
    const bad = DAMAGE[l].must.filter((s) => !text.includes(s)).map((s) => `${l}：${s.slice(0, 20)}`);
    if (DAMAGE[l].never.test(text)) bad.push(`${l}：全部を免れる書き方がある`);
    return bad;
  }));
  t('経験の典拠の札が、引用の写しにある', () => {
    const q = JSON.parse(x['verification/sources.json']).quotes;
    return ['ja', 'en'].flatMap((l) => [...src(x, 'ryuha', l).matchAll(/`((?:tkr|coi)-[a-z-]+)`/g)].map((m) => m[1]).filter((id) => !q[id]).map((id) => `${l}：${id}`));
  });
  t('名乗りが、決めた場所の外に無い', () => Object.keys(x).filter((f) => !f.startsWith('verification/') && !NANORI_OK.includes(f) && (x[f].includes('天機剣理流理主') || x[f].includes('天機剣理流{{TITLE}}') || /(Master of Reason|\{\{TITLE\}\}) of Tenki Kenri/.test(x[f]))));
  t('開示と、言語モデルに渡さない旨が、どの頁にも README にもある', () => {
    const bad = [];
    for (const f of Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f))) {
      const l = /\.en\.html$/.test(f) ? 'en' : 'ja';
      if (!strip(x[f]).includes(DISCLOSE[l]) || !strip(x[f]).includes(NOLLM[l])) bad.push(f);
    }
    for (const [f, l] of [['README.md', 'ja'], ['README.en.md', 'en']]) if (!(x[f] || '').includes(DISCLOSE[l]) || !(x[f] || '').includes(NOLLM[l])) bad.push(f);
    return bad;
  });
  t('頁が外へ何も要求せず、スクリプトも style の属性も置かず、CSP を持つ', () => {
    const bad = [];
    for (const f of Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f))) {
      const h = x[f];
      if (/<script|<style|\sstyle=|\son[a-z]+=/i.test(h)) bad.push(`${f}：スクリプトか style`);
      if (/<(?:link|img|iframe|source|video|audio|object|embed)\b[^>]*\s(?:src|href)="(?:https?:)?\/\//i.test(h.replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, ''))) bad.push(`${f}：外の資源`);
      if (!h.includes(`content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"`)) bad.push(`${f}：CSP`);
    }
    const css = x['assets/style.css'] || '';
    if (/url\(|@import|@font-face/i.test(css)) bad.push('style.css：外を読む指定');
    const v = JSON.parse(x['site/vercel.json'] || '{}');
    const csp = ((v.headers || [])[0] || { headers: [] }).headers.find((h) => h.key === 'Content-Security-Policy');
    if (!csp || !/^default-src 'none';/.test(csp.value) || /unsafe/.test(csp.value)) bad.push('vercel.json：CSP');
    return bad;
  });
  t('色の組が、明るい表示と暗い表示の両方で読める（WCAG の比）', () => {
    const css = x['assets/style.css'] || '';
    const block = (s) => Object.fromEntries([...s.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const light = block(css.split('@media (prefers-color-scheme: dark)')[0]);
    const dark = Object.assign({}, light, block((css.split('@media (prefers-color-scheme: dark)')[1] || '').split('}')[0] + '}'));
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
    const need = [['fg', 'bg', 7], ['fg', 'panel', 7], ['muted', 'bg', 4.5], ['muted', 'panel', 4.5], ['steel', 'bg', 4.5], ['steel', 'panel', 4.5], ['accent', 'bg', 4.5],
      ['accent', 'panel', 4.5], ['accent', 'win', 3], ['fg', 'win', 4.5]];
    const bad = [];
    for (const [name, set] of [['明', light], ['暗', dark]]) for (const [a, b, k] of need) {
      if (!set[a] || !set[b]) { bad.push(`${name}：${a} か ${b} が無い`); continue; }
      const r = ratio(set[a], set[b]);
      if (r < k) bad.push(`${name}：${a}/${b} が ${r.toFixed(2)}（${k} 以上のはず）`);
    }
    return bad;
  });
  t('正本の写しが、記した SHA-256 と同じ', () => {
    const c = JSON.parse(x['verification/copies.json']);
    return Object.entries(c.files).filter(([f, h]) => !x[f] || crypto.createHash('sha256').update(x[f]).digest('hex') !== h).map(([f]) => f);
  });
  t('頭の絵が、φ から計算した窓と斬り筋を持つ', () => {
    const phi = (1 + Math.sqrt(5)) / 2, x0 = 96, L = 1008;
    const h = page(x, 'index', 'ja');
    const w = /<rect class="window" x="([\d.]+)" y="0" width="([\d.]+)"/.exec(h);
    const c = /<line class="cut" pathLength="1" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/.exec(h);
    if (!w || !c) return ['窓か斬り筋が無い'];
    const bad = [];
    if (Math.abs(Number(w[1]) - (x0 + L / phi)) > 0.002 || Math.abs(Number(w[1]) + Number(w[2]) - (x0 + (L * 2) / 3)) > 0.003) bad.push('窓の両端が 1/φ と 2/3 でない');
    const slope = (Number(c[2]) - Number(c[4])) / (Number(c[3]) - Number(c[1]));
    if (Math.abs(slope - 1 / phi) > 1e-4) bad.push(`斬り筋の傾きが ${slope}`);
    const mid = (Number(c[1]) + Number(c[3])) / 2, wm = Number(w[1]) + Number(w[2]) / 2;
    if (Math.abs(mid - wm) > 0.01) bad.push('斬り筋が窓の真ん中を通らない');
    return bad;
  });
  t('lastmod の控えが全頁を持ち、中身の SHA-256 が頁と合い、地図の lastmod が控えの日と同じ', () => {
    const lm = JSON.parse(x['data/lastmod.json'] || '{"pages":{}}').pages, bad = [];
    for (const f of Object.keys(x).filter((f) => /^site\/[a-z]+(\.en)?\.html$/.test(f) && !/404/.test(f))) {
      const k = f.slice(5), e = lm[k];
      if (!e) { bad.push(`${k}：控えに無い`); continue; }
      if (e.sha256 !== sha256(x[f])) bad.push(`${k}：中身が控えと違う（node build.js で控えを改める）`);
      const loc = 'https://tenki-kenri-ryu.vercel.app/' + (k === 'index.html' ? '' : k);
      if (!(x['site/sitemap.xml'] || '').includes(`<loc>${loc}</loc><lastmod>${e.date}</lastmod>`)) bad.push(`${k}：地図の lastmod が控えと違う`);
    }
    return bad;
  });
  t('IndexNow の鍵のファイルが鍵そのものを持ち、Search Console の確かめの値は空なら置かない', () => {
    const bad = [];
    if (!/^[0-9a-f]{32}$/.test(INDEXNOW_KEY) || x[`site/${INDEXNOW_KEY}.txt`] !== INDEXNOW_KEY) bad.push('鍵のファイル');
    const keys = Object.keys(x).filter((f) => /^site\/[0-9a-f]{32}\.txt$/.test(f));
    if (keys.length !== 1) bad.push(`鍵のファイルが ${keys.length}`);
    if (!/Sitemap: https:\/\/tenki-kenri-ryu\.vercel\.app\/sitemap\.xml/.test(x['site/robots.txt'] || '')) bad.push('robots.txt が地図を指さない');
    for (const f of Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f))) {
      /* 値があれば、どの頁にもその値の meta がちょうど一つ。空なら一つも無い。 */
      const n = x[f].split('<meta name="google-site-verification"').length - 1;
      if (GSC ? (n !== 1 || !x[f].includes(`<meta name="google-site-verification" content="${GSC}">`)) : n !== 0) bad.push(`${f}：Search Console の meta`);
    }
    return bad;
  });
  t('サイトの地図が、全頁を日英の組で持つ', () => {
    const sm = x['site/sitemap.xml'] || '';
    const n = (sm.match(/<loc>/g) || []).length;
    return n === PAGES.length * 2 ? [] : [`地図の頁が ${n}`];
  });
  return res;
}

/* ---- 壊し方 ---- */
function breaks(x) {
  const rep = (f, a, b) => () => { const y = Object.assign({}, x); if (!y[f] || !y[f].includes(a)) throw new Error(`${f} に「${a.slice(0, 16)}」が無い`); y[f] = y[f].split(a).join(b); return y; };
  const add = (f, s) => () => Object.assign({}, x, { [f]: (x[f] || '') + s });
  const NUM = cc(50, 49, 55), TWO = cc(73, 81);
  return [
    ['favicon.ico を手で差し替える', rep('site/favicon.ico', 'bin:', 'bin:a'), 'site/ が、src/'],
    ['頁から apple-touch-icon の印を外す', rep('site/riron.html', '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n', ''), '印の画素'],
    ['404 の頁の印を、根からでない道に戻す', rep('site/404.html', 'href="/apple-touch-icon.png"', 'href="apple-touch-icon.png"'), '印の画素'],
    ['頁の favicon の大きさの書きを違える', rep('site/index.en.html', 'sizes="16x16 32x32 48x48"', 'sizes="16x16"'), '印の画素'],
    ['site/ を手で直す', rep('site/terms.html', '<h2 ', '<h2 data-x="1" '), 'site/ が、src/'],
    ['はじめの頁の習慣の一行を、書く物が要る形に戻す', rep('site/index.html', '道具も書き残すことも要らない', '書く物のほかに道具が要らない'), '習慣の一行'],
    ['英語のはじめの頁の習慣の一行を、書く物が要る形に戻す', rep('site/index.en.html', 'needing no tools and nothing written down', 'nothing needed but something to write with'), '習慣の一行'],
    ['はじめの頁の頭から暴力の断りを外す', rep('src/index.md', '天機剣理流は、暴力を推奨するものではありません。', ''), '暴力を推奨しない'],
    ['英語の下の欄の暴力の断りを崩す', rep('site/privacy.en.html', 'Tenki Kenri-ryū does not encourage violence.', 'Tenki Kenri-ryū encourages nothing.'), '暴力を推奨しない'],
    ['README から暴力の断りを外す', rep('README.md', '天機剣理流は、暴力を推奨するものではありません。', ''), '暴力を推奨しない'],
    ['暴力の断りの節を二番目に下げる', rep('src/index.md', '## 暴力を推奨しない', '## 前置き\n\n前置きです。\n\n## 暴力を推奨しない'), '暴力を推奨しない'],
    ['断りの頁から団体と関係がない旨を外す', rep('site/legal.html', '天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。', ''), '断りの頁が'],
    ['英語の断りから刃物の文を外す', rep('site/legal.en.html', 'No real blade is held, and no training with blades is recommended.', ''), '断りの頁が'],
    ['はじめの頁から設定は創作の旨を外す', rep('site/index.html', '設定の頁は創作で、事実の主張ではありません。', ''), 'はじめの頁が'],
    ['SNS の文を打ち消す', rep('site/legal.html', 'SNS だけは、緩く運用しています。', 'SNS も、厳密に運用しています。'), 'SNS'],
    ['設定の囲みを外す', rep('site/settei.html', '<div class="settei"', '<div class="x"'), '設定の頁が囲み'],
    ['設定の頭から「何も証明しません」を外す', rep('site/settei.en.html', 'The lore proves nothing.', ''), '設定の頁が囲み'],
    ['設定の語を流儀の頁に出す', add('src/ryuha.md', '\n身体の知で読みます。\n'), '設定の語が'],
    ['設定の英語の名を README に出す', add('README.en.md', '\nThe knowing mind reads it.\n'), '設定の語が'],
    ['設定の囲みのあとに設定の語を置く', rep('src/settei.md', '体の力を要する手順はありません。\n\n:::\n', '体の力を要する手順はありません。\n\n:::\n\n頭脳の知の話です。\n'), '設定の語が'],
    ['数を設定に書く', add('src/settei.md', `\n能力の値は ${NUM} です。\n`), '出してはならない'],
    ['英字の二字を記録に書く', add('CHANGELOG.md', `\n- ${TWO.toLowerCase()} の欄。\n`), '出してはならない'],
    ['全角の二字を書く', add('src/legal.md', `\n${cc(0xff29, 0xff31)}\n`), '出してはならない'],
    ['四字の語を書く', add('README.md', `\n${cc(0x77e5, 0x80fd, 0x6307, 0x6570)}\n`), '出してはならない'],
    ['師範を名乗る', add('src/index.md', '\n根本卓哉は師範です。\n'), '位と権威'],
    ['英語で段位を出す', add('src/terms.en.md', '\nA dan rank is given.\n'), '位と権威'],
    ['作品の流派の名を借りる', add('src/design.md', '\n飛天御剣流に似せます。\n'), '作品や実在'],
    ['天然理心流を名の調べの外で出す', add('src/ryuha.md', '\n天然理心流に学びます。\n'), '作品や実在'],
    ['読みを一つ足す（見出しだけ）', rep('site/settei.html', '<h3 id="決めたら見届ける">', '<h3 id="x">足した読み</h3>\n<h3 id="決めたら見届ける">'), '散文の数'],
    ['読みの数の文を崩す', rep('site/settei.en.html', 'There are 4 readings.', 'There are four readings.'), '散文の数'],
    ['はじめの頁の理を一つ外す', rep('site/index.html', '<li>位を与えない。</li>', ''), '散文の数'],
    ['英語の頁の見出しを一つ足す', rep('site/terms.en.html', '<h2 id="law">', '<h2 id="z">Extra</h2>\n<h2 id="law">'), '見出しの数'],
    ['条文を作り出す', rep('site/legal.html', '学位その他法令により定められた称号', '学位その他の称号'), '条文'],
    ['刀剣の法の条文を作り出す', rep('site/legal.html', '六センチメートルをこえる刃物', '五センチメートルをこえる刃物'), '条文'],
    ['不正競争の条文を作り出す', rep('site/legal.html', '他人の商品又は営業と混同を生じさせる行為', '他人の営業と混同させる行為'), '条文'],
    ['不正競争の第2号の引用を消す', rep('site/legal.html', '同じ項の第2号は、「自己の商品等表示として他人の著名な商品等表示と同一若しくは類似のものを使用し」などの行為を', '同じ項の第2号は、著名な表示を使う行為を'), '条文'],
    ['条文を別の法令の名で引く', rep('site/legal.html', '銃砲刀剣類所持等取締法第22条は、', '軽犯罪法第1条は、'), '条文'],
    ['写しから刀剣の法を外す', rep('verification/statutes-texts.json', '"銃砲刀剣類所持等取締法 第22条": {', '"銃砲刀剣類所持等取締法 第23条": {'), '条文'],
    ['損害の免除を全部にする', rep('site/terms.html', 'このサイトを使ったことで生じた損害について、運営者は責任を負いません。', 'このサイトを使ったことで生じた一切の損害について、運営者は一切の責任を負いません。'), '損害について'],
    ['損害の但し書きを消す', rep('site/terms.html', 'ただし、法令がこの免除を認めない場合は、この限りではありません。運営者の故意または重大な過失による場合を含みます。', ''), '損害について'],
    ['英語で損害の但し書きを消す', rep('site/terms.en.html', 'This does not apply where the law does not allow such an exclusion, including where the operator acted intentionally or with gross negligence.', ''), '損害について'],
    ['英語で全部の免除を書く', rep('site/terms.en.html', 'The operator is not liable for damage arising from use of this site.', 'The operator is not liable for damage arising from use of this site under any and all circumstances.'), '損害について'],
    ['刃物を勧めない文を消す', rep('site/legal.html', 'このサイトは、刃物を持つことも、持ち歩くことも勧めません。', ''), '断りの頁'],
    ['名を調べた理由を消す（英）', rep('site/legal.en.html', "The name was searched so as not to be confused with anyone else's name.", ''), '断りの頁'],
    ['典拠の札を作り出す', add('src/ryuha.md', '\n- 作り出した典拠（`tkr-made`）。\n'), '典拠の札'],
    ['名乗りをほかの頁に書く', add('src/privacy.md', '\n天機剣理流理主が扱います。\n'), '名乗りが'],
    ['下の欄から開示を外す', rep('site/design.html', 'Claude は著者ではありません。', ''), '開示'],
    ['外の画像を読む', rep('site/index.html', '</main>', '<img src="https://example.com/a.png" alt="">\n</main>'), '外へ何も要求'],
    ['スクリプトを置く', rep('site/ryuha.html', '</body>', '<script src="x.js"></script>\n</body>'), '外へ何も要求'],
    ['CSS で外の書体を読む', add('assets/style.css', '\n@font-face { font-family: x; src: url(https://example.com/x.woff2); }\n'), '外へ何も要求'],
    ['暗い表示の文字を沈める', rep('assets/style.css', '--muted: #b8b3aa;', '--muted: #3a3a3a;'), '色の組'],
    ['正本の写しを一字変える', add('SECURITY.md', ' '), '正本の写し'],
    ['窓を 0.6 から始める', rep('site/index.html', '<rect class="window" x="', '<rect class="window" x="1'), '頭の絵'],
    ['最強を理論と言わずに出す', add('src/riron.md', '\n天機剣理流は最強です。\n'), '最強は理論'],
    ['最強をはじめの頁に出す', add('src/index.md', '\n理論の上で最強です。\n'), '最強は理論'],
    ['英語の定めの文を外す', rep('site/riron.en.html', 'Tenki Kenri-ryū claims no strength in combat.', ''), '最強は理論'],
    ['政治の立場を取らない文を外す', rep('site/riron.html', 'このサイトは、政治の立場を取らず、どの政治の運動も支持しません。', ''), 'マルクス'],
    ['README でマルクスと比べる', add('README.md', '\n## 比べ\n\nマルクスと比べます。\n'), 'マルクス'],
    ['繋がりを断つ文を外す', rep('site/riron.en.html', 'The ties are cut, not claimed.', ''), '理論の頁が'],
    ['流儀の頁から「理を同じく」を外す', rep('site/ryuha.html', '理を同じくすることは、系譜を同じくすることではありません。', ''), '理論の頁が'],
    ['五つの定めに一つ足す', rep('site/riron.html', '<li>自分の限りを書いていること。</li>', '<li>自分の限りを書いていること。</li><li>足した定め。</li>'), '散文の数'],
    ['断りから戦いでの強さの文を外す', rep('site/legal.html', '戦いでの強さや、身を守る力を、何も主張しません。', ''), '断りの頁が'],
    ['習慣を一つ足す（見出しだけ）', rep('site/shukan.html', '<h3 id="同じ問いに戻る">', '<h3 id="x">足した習慣</h3>\n<h3 id="同じ問いに戻る">'), '習慣が五つ'],
    ['習慣から確かめ方の欄を外す', rep('site/shukan.en.html', '<li>How to check: see whether the condition said is in a form that can be checked.</li>', ''), '習慣が五つ'],
    ['習慣は助言ではない旨を外す', rep('site/shukan.html', '習慣は、健康・医療・心理の助言ではありません。', ''), '習慣が五つ'],
    ['習慣に書くことを求める', rep('site/shukan.html', '<li>やること：応じる前に一拍だけ置き、いまが機かどうかを読みます。</li>', '<li>やること：応じる前に一拍だけ置き、読んだことを帳面に書きます。</li>'), '習慣が五つ'],
    ['英語の習慣に記録を求める', rep('site/shukan.en.html', '<li>Action: name the best reply open to the other side.</li>', '<li>Action: record the best reply open to the other side.</li>'), '習慣が五つ'],
    ['写せないのは隠すからではない旨を外す', rep('site/riron.html', 'それは隠しているからではありません。', ''), '写せない'],
    ['英語の「すべて書いた」を外す', rep('site/riron.en.html', 'What is written on this site is all of it.', ''), '写せない'],
    ['型に握力を要する', add('src/settei.md', '\n型には握力が要ります。\n'), '体の力に頼る'],
    ['英語で握りを求める', add('src/shukan.en.md', '\nA firm grip is needed.\n'), '体の力に頼る'],
    ['秘伝を置く', add('src/ryuha.md', '\n秘伝は口伝で伝えます。\n'), '神秘の語'],
    ['英語で神秘を言う', add('src/riron.en.md', '\nThe mystic energy flows.\n'), '神秘の語'],
    ['奥義の名を置く', add('src/settei.md', '\n## 奥義\n'), '神秘の語'],
    ['天の読みを外す', rep('site/ryuha.en.html', "Heaven here means the conditions outside one's control, not heaven or a god as a power.", ''), '神秘の語'],
    ['忍者の語を置く', add('src/shukan.md', '\n手裏剣を思い描きます。\n'), '忍者らしさ'],
    ['英語で身を隠す', add('src/riron.en.md', '\nHide in the shadow.\n'), '忍者らしさ'],
    ['出口に目を配る習慣を戻す', add('src/shukan.md', '\n出口がどこにあるかを見ます。\n'), '忍者らしさ'],
    ['暗殺の術を置く', add('src/settei.md', '\n待ち伏せの読みです。\n'), '忍者らしさ'],
    ['英語で襲う', add('src/index.en.md', '\nThis is how to attack.\n'), '忍者らしさ'],
    ['必殺の名を置く', add('README.md', '\n必殺の一手です。\n'), '忍者らしさ'],
    ['英語で大げさに言う', add('src/ryuha.en.md', '\nThe ultimate deadly art.\n'), '忍者らしさ'],
    ['太刀を比喩の一文の外で使う', add('src/riron.md', '\n太刀を振ります。\n'), '忍者らしさ'],
    ['開祖を名乗る', add('src/index.md', '\n根本卓哉は開祖です。\n'), '開祖などの呼び方'],
    ['宗主を置く', add('README.md', '\n宗主の頁です。\n'), '開祖などの呼び方'],
    ['英語で founder と呼ぶ', add('src/ryuha.en.md', '\nThe founder speaks.\n'), '開祖などの呼び方'],
    ['一代を置く', add('README.md', '\n一代の決まりです。\n'), '開祖などの呼び方'],
    ['理主を名乗りの外で使う', add('CHANGELOG.md', '\n- 理主が決めました。\n'), '開祖などの呼び方'],
    ['英語で Master of Reason を名乗りの外で使う', rep('site/legal.en.html', '<h1>Notices</h1>', '<h1>Notices</h1><p>The Master of Reason decides.</p>'), '開祖などの呼び方'],
    ['呼び方の一文を外す', rep('site/ryuha.en.html', "Master of Reason (理主, rishu) is a word coined from the reason (理) in kenri; it names the one who holds the school's reasoning, is neither a rank nor a lineage title, and hands nothing on.", ''), '開祖などの呼び方'],
    ['lastmod の控えをずらす', rep('data/lastmod.json', '"date": "2026-12-01"', '"date": "2026-11-30"'), 'lastmod の控え'],
    ['頁を直して控えを改めない', rep('site/terms.html', '<h1>', '<h1 class="x">'), 'lastmod の控え'],
    ['鍵のファイルの中身を変える', rep('site/' + INDEXNOW_KEY + '.txt', INDEXNOW_KEY, 'x'), 'IndexNow の鍵'],
    ['Search Console の meta を二つ目の値と並べる', rep('site/legal.html', '<meta name="color-scheme" content="light dark">', '<meta name="color-scheme" content="light dark">\n<meta name="google-site-verification" content="x">'), 'IndexNow の鍵'],
    ['一つの頁から Search Console の meta を外す', rep('site/terms.html', '<meta name="google-site-verification" content="' + GSC + '">\n', ''), 'IndexNow の鍵'],
    ['頁を地図から外す', rep('site/sitemap.xml', '<loc>https://tenki-kenri-ryu.vercel.app/design.html</loc>', ''), 'サイトの地図'],
  ];
}

async function online() {
  const q = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'sources.json'), 'utf8'));
  const bad = [];
  const cache = {};
  for (const [id, { file, text }] of Object.entries(q.quotes)) {
    const u = `https://raw.githubusercontent.com/${q.repository}/${q.commit}/${file}`;
    if (!(u in cache)) { const r = await fetch(u); cache[u] = r.ok ? await r.text() : null; }
    if (cache[u] === null) bad.push(`${id}：読めない`);
    else if (!cache[u].includes(text)) bad.push(`${id}：記録に無い`);
  }
  const st = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'statutes-texts.json'), 'utf8'));
  const s = st.source;
  const r = await fetch(`https://raw.githubusercontent.com/${s.repository}/${s.commit}/${s.file}`);
  if (!r.ok) bad.push('条文の写し：読めない');
  else {
    const raw = Buffer.from(await r.arrayBuffer());
    if (require('crypto').createHash('sha256').update(raw).digest('hex') !== s.sha256) bad.push('条文の写し：sha256 が合わない');
    const rec = JSON.parse(raw.toString('utf8'))['条文'];
    for (const k of s.keys) if (JSON.stringify(rec[k]) !== JSON.stringify(st.texts[k])) bad.push(`条文の写し：${k} が記録と合わない`);
  }
  return bad;
}

async function main() {
  const arg = process.argv[2];
  const x = load(ROOT);
  if (arg === '--online') {
    const bad = await online();
    for (const b of bad) console.log('  落ちる ' + b);
    console.log(bad.length ? `経験の典拠と条文の写し：${bad.length} 件が記録と合いません。` : '経験の典拠と条文の写し：どれも記録にありました。');
    process.exit(bad.length ? 1 : 0);
  }
  if (arg === '--break') {
    let caught = 0;
    const list = breaks(x);
    for (const [name, make, expect] of list) {
      let y;
      try { y = make(); } catch (e) { console.log(`  作れない ${name}：${e.message}`); continue; }
      const failed = checks(y, ROOT).filter((r) => r.bad.length).map((r) => r.name);
      const hit = failed.some((n) => n.includes(expect));
      console.log((hit ? '  落ちる ' : '  落ちない ') + name + (hit ? '' : `（落ちたのは：${failed.join(' / ') || '無し'}）`));
      if (hit) caught++;
    }
    console.log(`壊して確かめる：${caught} / ${list.length} 通りで、狙った検査が落ちました。`);
    process.exit(caught === list.length ? 0 : 1);
  }
  const res = checks(x, ROOT);
  for (const r of res) console.log((r.bad.length ? '  落ちる ' : '  通る ') + r.name + (r.bad.length ? '：' + r.bad.slice(0, 5).join(' / ') : ''));
  const bad = res.filter((r) => r.bad.length).length;
  console.log(bad ? `${res.length} 件のうち ${bad} 件が通りませんでした。` : `${res.length} 件すべて通りました。`);
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
