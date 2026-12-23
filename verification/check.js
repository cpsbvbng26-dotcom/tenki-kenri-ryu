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
const BOOKJS = require(path.join(ROOT, 'tools', 'book.js'));
const { build, BOOK_FILES, PLAN, ICONS, PAGES, GSC, INDEXNOW_KEY, sha256, OKITE, WORKS, AYUMI } = require(path.join(ROOT, 'build.js'));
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
const BIN = /\.(png|ico|pdf)$/;
const binKey = (buf) => 'bin:' + require('crypto').createHash('sha256').update(buf).digest('hex').replace(/[0-9a-f]/g, (h) => 'abcdefghijklmnop'[parseInt(h, 16)]);
/* 本の PDF の字（2026-12-15）。pdftotext で読み、記号の鍵（PDFTEXT）の下に置く。記号の鍵なので、ファイルを一つずつ見る検査には掛からない。 */
const PDFTEXT = Symbol('pdftext');
function pdfText(file) {
  try { return execFileSync('pdftotext', ['-enc', 'UTF-8', file, '-'], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; }
}
function load(root) {
  const x = {};
  for (const f of tracked(root)) x[f] = BIN.test(f) ? binKey(fs.readFileSync(path.join(root, f))) : fs.readFileSync(path.join(root, f), 'utf8');
  x[PDFTEXT] = {};
  for (const f of Object.keys(x).filter((f) => /^site\/book\/.*\.pdf$/.test(f))) x[PDFTEXT][f] = pdfText(path.join(root, f));
  return x;
}

/* ---- 決めたこと ---- */
const TENNEN = { ja: '字面の近い実在の流派に天然理心流があり、天機剣理流はこれと関係がありません。', en: 'The nearest real name is Tennen Rishin-ryū (天然理心流), and Tenki Kenri-ryū has no relation to it.' };
const VOW = {
  ja: ['天機剣理流は、暴力を推奨するものではありません。', '剣・斬り・型は、身を律する理と稽古の言葉であり、人を傷つけるためのものではありません。'],
  en: ['Tenki Kenri-ryū does not encourage violence.', 'The sword, the cut and the forms are words for the reason that governs the body and for training; they are not for harming anyone.'],
};
/* 創作武術（2026-12-01、利用者が求めた）。はじめの頁と断りの頁に、この二文を置く。作り話の断りは置かない。 */
const SOUSAKU = {
  ja: ['天機剣理流は、根本卓哉が創った創作武術です。', '伝統の流派ではなく、どの流派の系譜にも属しません。'],
  en: ['Tenki Kenri-ryū is a martial art created by Takuya Nemoto.', 'It is not a traditional school and belongs to the lineage of no school.'],
};
/* 位置づけ（2026-12-11、利用者が求めた）。伝統武術より下、空想の設定遊びより上の、自身の象徴としての剣をかたどったブランド。はじめの頁に置く。 */
const BRAND = {
  ja: ['天機剣理流は、根本卓哉が自身の象徴として剣をかたどったブランドです。', '伝統武術ではありません。', '空想の設定を楽しむ遊びでもありません。'],
  en: ['Tenki Kenri-ryū is a brand that Takuya Nemoto shaped after the sword as a symbol of himself.', 'It is not a traditional martial art', 'Nor is it a game of make-believe settings'],
};
/* 作り話の断りの形。読む文（src・site・README）のどこにも置かない。 */
const FICTION = { ja: ['設定の頁', 'この頁は設定', '事実の主張ではありません', '創作であり', '設定は、'], en: [/\blore\b/i, /\bfiction\b/i, /not a claim of fact/i] };
/* 身体の知・頭脳の知は、稽古が育てることを目指すものとしてだけ書く。語は、この文の中だけに許す。 */
const AIM_TERMS = ['身体の知', '頭脳の知', 'knowing body', 'knowing mind'];
const AIM_OK = ['稽古は、身体の知と頭脳の知の二つを育てることを目指す。', '身体の知は、機を身で先に感じ取る働きである。', '頭脳の知は、哲学とゲーム理論の考え方で、機と相手の応じ方を読む働きである。',
  '身体の知：機を身で先に感じ取る働き。稽古が育てることを目指すもの。', '頭脳の知：哲学とゲーム理論の考え方で、機と相手の応じ方を読む働き。稽古が育てることを目指すもの。',
  '身体の知と頭脳の知は、稽古が育てることを目指すものであり、誰かが持つ能力の主張ではありません。',
  'Training aims to cultivate two kinds of knowing: the knowing body and the knowing mind.', 'The knowing body is the working that senses the moment first, with the body.',
  "The knowing mind is the working that reads the moment and the other's responses with the ways of thinking of philosophy and game theory.",
  'Knowing body (身体の知): the working that senses the moment with the body first. Something training aims to grow.',
  "Knowing mind (頭脳の知): the working that reads the moment and the other's response with the ways of thinking of philosophy and game theory. Something training aims to grow.",
  "The knowing body and the knowing mind are what training aims to grow; they are not a claim about anyone's abilities."];
/* 運営者の能力を主張しない。主張しないと言う一文の外に、能力の語を運営者に結ばない。 */
const ABILITY = { ja: /(根本卓哉|運営者|天機剣士|理主)(は|が|の)[^。]{0,40}(能力|才能|天賦|達人|使い手)/, en: /(Nemoto|operator)[^.]{0,60}\b(abilit|talent|gifted|adept|master of the art)/i };
const ABILITY_OK = ['運営者の能力について、何も主張しません。', 'No claim is made about the abilities of the operator.'];
/* 同姓同名と分ける一文（2026-12-01、利用者が求めた）。ほかのサイトと一字一句同じ。どの頁の下の欄と、断りの頁と、README に置く。 */
const IDENT = {
  ja: 'このサイトの根本卓哉は、ORCID 0009-0000-1406-0547 の根本卓哉です。同姓同名の別の方とは関係がありません。',
  en: 'The Takuya Nemoto of this site is the holder of ORCID 0009-0000-1406-0547, and is unrelated to anyone else of the same name.',
  href: 'https://orcid.org/0009-0000-1406-0547',
};
const LEGAL = {
  ja: ['天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。', '既存の流派から派生したものではなく、どの団体の承認も受けていません。',
    '運営者が稽古した合氣道の団体も、ここに含みます。', 'その団体の名を、このサイトには書きません。', '氣について、何も主張しません。肯定も否定もしません。',
    '系譜も伝書も伝承も由緒も、何も名乗りません。', '会員を募らず、費用を取らず、免状を出さず、教えず、継がせません。',
    '名乗りは根本卓哉ひとりのもので、前にも後にも、同じ名乗りの者は立ちません。', '剣は、理と象徴として持つもので、武器として持つものではありません。', '実の刃物を持たず、刃物を使う稽古も勧めません。',
    '健康・心身・霊的な面での働きを、何も主張しません。', 'この名乗りは、法令が定める称号ではありません。',
    'この読みは、弁護士の確認を受けていません。', '2026-12-01 の Web 検索では、天機剣理流という名の流派は見つかりませんでした。',
    '字面の近い実在の流派に天然理心流があり、天機剣理流はこれと関係がありません。', '商標の登録簿は、確かめていません。', '運営者は、2026-12-01 に、登録簿を確かめないと決めました。',
    '剣の理が合気道と同じだというのは担い手自身の読みで、合気道についての主張ではありません。', '稽古によって、戦いや護身で結果が出ることを保証しません。',
    'このサイトは、刃物を持つことも、持ち歩くことも勧めません。', '同じ条のただし書きは、刃体の長さが八センチメートル以下のはさみや折りたたみ式のナイフなどで、政令で定めるものを除いています。', '名を調べたのは、ほかの人の名と混同させないためです。',
    '天機剣理流は商品でも営業でもありませんが、この二つの号に近づかないよう、名を調べました。', '運営者の能力について、何も主張しません。', 'ほかの武術や、どの団体の段や称号とも、強さを比べません。',
    '武術の教室でも、流派の窓口でもなく、個人に教えることも、稽古の場を開くこともしません。', '体術を、人を傷つけるためにも、争いを起こすためにも用いないものとします。',
    /* 法的な立場と守り手（2026-12-04、利用者が求めた）。団体でなく、守り手は位でも継承でもない。 */
    '団体ではありません。構成員も会員も募りません。法人格はありません。', '武道団体や流派は、法令が定める区分ではありません。天機剣理流は、どの武道の連盟や協会にも加わっておらず、その承認も受けていません。',
    '守り手は、位でも、免状でもありません。名乗りを継がず、技の腕について何も示さず、教えを受け継ぐ者でもありません。この剣理が記すことはすべてサイトにあり、隠した教えはありません。',
    '守り手を託すことは、誰かの技を認めることでも、位を与えることでもありません。', '変更の記録に託したことが残っていない者は、守り手ではありません。', '選考は、オンラインの外で会って話をして行います。オンラインでは、申し込みも推薦も受けません。', 'いまは、守り手はいません。'],
  en: ['Tenki Kenri-ryū has no relation to any existing school or any organisation.', 'It is not derived from any existing school, and no organisation has approved it.',
    'This includes the aikido organisation with which the operator trained.', 'The name of that organisation is not written on this site.', 'No claim is made about ki, either for or against.',
    'No lineage, transmission document, transmission or pedigree is claimed.', 'No members are sought, no fee is taken, no certificate is issued, nothing is taught and nothing is handed on.',
    "The title belongs to Takuya Nemoto alone; no one before or after holds it.", 'The sword is held as a reason and a symbol, not as a weapon.', 'No real blade is held, and no training with blades is recommended.',
    'No claim is made about any benefit to health, mind or spirit.', "This title is not a title set by law.",
    'This reading has not been checked by a lawyer.', 'A web search on 2026-12-01 found no school named Tenki Kenri-ryū.',
    'The nearest real name is Tennen Rishin-ryū (天然理心流), and Tenki Kenri-ryū has no relation to it.',
    'The trademark register has not been checked.', 'On 2026-12-01, the operator decided not to check the register.',
    "That the reason of the sword is shared with aikido is the bearer's own reading, not a claim about aikido.", 'No result in fighting or in self-defence is guaranteed by training.',
    'This site recommends neither holding nor carrying a blade.', 'A proviso in the same article excludes certain scissors, folding knives and other blades of eight centimetres or less specified by Cabinet Order.', "The name was searched so as not to be confused with anyone else's name.",
    'Tenki Kenri-ryū is neither goods nor a business, but the name was searched so as to stay clear of these two items.',
    'The Act on Controlling the Possession of Firearms or Swords and Other Such Weapons, Article 22, forbids anyone to carry a blade longer than six centimetres, except for work or another justifiable reason.',
    'The Unfair Competition Prevention Act, Article 2, paragraph 1, item 1 treats as unfair competition', 'No claim is made about the abilities of the operator.',
    'It compares its strength with no other martial art and with the grades or titles of no organisation.',
    'It is not a martial arts class or the office of a school; it teaches no individual and opens no place of training.', 'The body art is not to be used to harm anyone or to start a quarrel.',
    'It is not an organisation. It seeks no members. It has no legal personality.', '"Martial arts organisation" and "school" are not categories set by law. Tenki Kenri-ryū belongs to no martial arts federation or association, and none has approved it.',
    'The keeper is neither a rank nor a certificate. The keeper does not take on the self-given name, says nothing about anyone\'s skill in the techniques, and does not inherit any teaching.',
    'Entrusting the task is neither recognising anyone\'s skill nor giving a rank.', 'No one is the keeper unless the change log records the entrusting.', 'The selection is made by meeting and talking outside the internet. No application or recommendation is received online.', 'At present there is no keeper.'],
};
/* 安全（2026-12-01）。体術の稽古の危うさと、指導者・床・受身・当身・扱わない技を、断りの頁に置く。 */
const SAFETY = {
  ja: ['体術の稽古には、けがの危険があります。', '体を動かす稽古は、自分の体の状態の範囲で、平らで滑らない場所で行うものです。',
    '相手と組む稽古、投げ、寝技、受身は、資格のある指導者のもと、畳など適した床の上で行うものです。', '受身は、日々の一人稽古に入れません。', '当身は、相手に当てずに止めます。',
    '首を絞める技、関節を極める技、急所を打つ技は、このサイトでは扱いません。', '痛みや違和感があれば、そこでやめます。', '持病やけがのある人、体の状態に不安のある人は、医師に相談してから行うものです。',
    '未成年の人は、保護者の同意と見守りのもとで行うものです。', 'このサイトの記述は、稽古の考え方を記したもので、個々の人の体に合わせた指導ではありません。',
    '稽古で生じたけがや損害の責任は、利用規約の損害についての節のとおりで、法令が認める以上に運営者の責任を軽くしません。'],
  en: ['Training in the body art carries a risk of injury.', "Training that moves the body is done within the limits of one's own condition, in a flat place that is not slippery.",
    'Training with a partner, throws, ground techniques and breakfalls are done under a qualified instructor, on a suitable floor such as tatami.', 'Breakfalls are not part of the daily solo training.',
    'Atemi is stopped short of the partner.', 'Techniques that choke the neck, lock joints or hit vital points are not dealt with on this site.', 'Training stops at the first pain or discomfort.',
    'Anyone with a chronic condition or injury, or unsure of their condition, consults a doctor before training.', "Minors train with a guardian's consent and under a guardian's watch.",
    "What this site describes is a way of thinking about training, not instruction fitted to any individual's body.",
    "Responsibility for injury or loss in training follows the section on damages in the Terms, and the operator's liability is not reduced beyond what the law allows."],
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
  ja: ['天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。どこの承認も受けていません。', '稽古は素手で行います。実の刃物を持たず、刃物を使う稽古も勧めません。',
    '健康・心身・霊的な面での働きを、何も主張しません。', '体を動かす稽古は、自分の体の状態の範囲で、安全を確かめて行うものです。'],
  en: ['Tenki Kenri-ryū has no relation to any existing school or any organisation. No one has approved it.', 'Training is empty-handed. No real blade is held, and no training with blades is recommended.',
    'No claim is made about any benefit to health, mind or spirit.', "Training that moves the body is done within the limits of one's own physical condition, after making sure it is safe."],
};
const SNS = {
  ja: ['SNS だけは、緩く運用しています。', '運営者の SNS の投稿は、このサイトの規程と検査の対象の外にあり、このサイトほど厳密には確かめていません。',
    'SNS の投稿とこのサイトの記載が食い違うときは、このサイトの記載が正です。', 'SNS の投稿は、このサイトの規程や約束の一部ではありません。', '緩いのは確かめの厳密さのことで、法令は SNS でも守ります。'],
  en: ['Only social media is run loosely.', "The operator's social media posts are outside this site's policies and checks, and are not verified as strictly as this site.",
    'Where a social media post and this site differ, this site prevails.', "Social media posts form no part of this site's terms or commitments.",
    'The looseness concerns only how strictly posts are checked; the law is observed on social media too.'],
};
/* 理論の頁（2026-12-01、2026-12-03 に改めた）。強さは稽古が目指す身の働きとしてだけ言い、何とも比べない。
 * 2026-12-03 に、「理論上最強格」と、研究の稿（予想・作用素）を武術の裏付けにする文を外した。名乗りの大きさと中身の差は、切り取られて
 * 笑いの種になる。最強の語と研究の語は、読む文に戻さない（OVERCLAIM）。 */
const STRENGTH = {
  ja: ['この剣理が強さと言うとき、それは稽古が目指す身の働きを指す。', '天機剣理流は、稽古によって戦いや護身で結果が出ることを保証しない。',
    'ほかの武術とも、どの団体の段や称号とも、強さを比べない。', 'どれも、理論が正しいことを示すものではない。',
    '正中・間・機・崩し・受身は、日本の武道で広く使われてきた言葉である。', 'この剣理が作った言葉ではない。', 'これは体の釣り合いの一般の事実であって、この剣理が見つけたことではない。'],
  en: ['When this art speaks of strength, it means the working of the body that training aims at.', 'Tenki Kenri-ryū does not guarantee any result in fighting or in self-defence from training.',
    "It compares its strength with no other martial art and with no organisation's grades or titles.", 'None of them shows that the theory is right.',
    'The centre line, distance, the moment, unbalancing and breakfalls are words long and widely used in the Japanese martial arts.', 'This art did not make them.',
    'This is a general fact of balance, not something this art found.'],
};
/* 読む文に出さない語（2026-12-03）。最強の名乗りと、研究の稿を武術の裏付けにする語。 */
const OVERCLAIM = {
  ja: ['最強', '黄金比の窓', '割引', 'Trinity', '縮小写像', '不動点', '解決済み', 'Imperial Selfhood', 'Celibate', 'マルクス', '写すことが極めて難しい', '練り上げた'],
  en: [/strongest/i, /golden-window/i, /discount/i, /Trinity/, /contraction mapping/i, /fixed point/i, /has been resolved/i, /Imperial Selfhood/, /Celibate/, /Marx/, /extremely hard to copy/i, /worked out over long experience/i],
};
/* 段・位の比べ（2026-12-01）。どの団体の段とも比べず、団体の名を出さない。 */
const RANKCMP = { ja: /([一二三四五六七八九十]|\d+)段(を|より|以上|相当|に並|を超)/, en: /\b(\d+(st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)[- ]dan\b|\bdan (grade|rank)s? (above|beyond|equal)/i };
const POLITICS = { ja: 'この剣理は、政治の立場を取らず、どの政治の運動も支持しない。', en: 'This art takes no political position and endorses no political movement.' };
const RIRON = {
  ja: ['ここで批判するのは伝承という仕組みの一般であり、実在のどの流派や団体のことでもない。', '繋がりは、名乗るのではなく、断つ。',
    '天機剣理流には、系譜も師も継承も、受け継いだものもない。', '理を同じくすることは、系譜を同じくすることではない。',
    '天機剣理流は、伝承の代わりに検証を、位の代わりに稽古の質を、系譜の代わりに理を置く。'],
  en: ['What is criticised here is the institution of transmission in general, not any real school or organisation.', 'The ties are cut, not claimed.',
    'Tenki Kenri-ryū has no lineage, no teacher, no succession and nothing inherited.', 'Sharing a reason is not sharing a lineage.',
    'Tenki Kenri-ryū puts verification in place of transmission, the quality of training in place of rank, and reason in place of lineage.'],
};
/* 日々の稽古（2026-12-01）。独りで数分、道具も相手も要らず、書き残すことを求めず、受身を入れない。 */
const DAILY = {
  ja: { head: '日々の稽古', fields: ['やること：', '鍛えるもの：', '気をつけること：', '確かめ方：'], says: ['日々の稽古は 5 つである。', 'どれも独りで、数分で終わり、道具も相手も要らない。',
    '受身は、日々の一人稽古に入れない。', '平らで滑らない床の上で、自分の体の状態の範囲で行う。'], nowrite: /書|記|メモ|帳|ノート|受身/ },
  en: { head: 'Daily practice', fields: ['Action:', 'What it trains:', 'Take care:', 'How to check:'], says: ['There are 5 daily practices.', 'Each is done alone, takes a few minutes, and needs neither equipment nor a partner.',
    'Breakfalls are not part of daily solo practice.', "They are done on a flat, non-slip floor, within the limits of one's own physical condition."],
    nowrite: /writ|record|note|paper|\blog|journal|diary|breakfall/i },
};
/* 型の譜の欄（2026-12-15）。掟・基本の要・体系の言明・拍。 */
const KATA_FIELDS = { ja: ['掟：', '要：', '体系：', '拍：'], en: ['Precept:', 'Fundamentals:', 'System:', 'Beats:'] };
/* オフィシャルファンクラブの案（2026-12-15、利用者が求めた）。案であり、いまは会員を募らない。申し込みの欄・会費・名簿を置かず、何も集めない。 */
const FANCLUB = {
  ja: { head: 'いまの状態', says: ['いまは会員を募っていません。', 'この頁は案です。', '申し込みの欄も、会費も、名簿もありません。', 'この頁から何かを送る道はなく、この案のために集めている情報もありません。',
    '会員は門下生ではありません。', '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。会員の書き込みも同じです。'], index: 'いまは会員を募っていません。',
    pointers: { legality: 'オフィシャルファンクラブは案の段階で、いまは会員を募っていません。', privacy: 'この案のために集めている情報はありません。' } },
  en: { head: 'Where things stand', says: ['At present, no members are being sought.', 'This page is a draft.', 'There is no application form, no membership fee and no list of members.',
    'There is no way to send anything from this page, and no information is being collected for this draft.', 'Members are not disciples.',
    'Nothing written by anyone other than the operator is given to any language model. The same applies to what members write.'], index: 'No members are sought now.',
    pointers: { legality: 'The official fan club is at the draft stage, and no members are being sought at present.', privacy: 'No information is being collected for this draft.' } },
};
/* 名が記録に出た日（流儀の頁の名の由来）。あゆみの年表で、変更の記録の日のほかに許す一日。 */
const NAME_DAY = '2026-09-15';
/* 同じ欄の並び（2026-12-01）。技域・基本の要・型・日々の稽古・騎士道の徳は、どれも同じ欄を同じ順に持つ。
 * [頁, 節の見出し（日・英）, 札の数, 欄（日・英）, 数を言う文（日・英）] */
const STRUCT = [
  ['taijutsu', ['基本の要', 'The fundamentals'], 9, [['要：', '誤り：'], ['Essentials:', 'Errors:']], ['基本の要は 9 項である。', 'There are 9 fundamentals.']],
  ['keiko', ['一人型', 'Solo forms'], 5, [['目的：', '順序：', '要点：', '誤り：'], ['Aim:', 'Order:', 'Key points:', 'Errors:']], ['一人型は 5 本である。', 'There are 5 solo forms.']],
  ['keiko', ['相対型', 'Paired forms'], 5, [['目的：', '役：', '運び：', '安全：', '誤り：'], ['Aim:', 'Roles:', 'Course:', 'Safety:', 'Errors:']], ['相対型は 5 本である。', 'There are 5 paired forms.']],
  ['keiko', ['日々の稽古', 'Daily practice'], 5, [DAILY.ja.fields, DAILY.en.fields], ['日々の稽古は 5 つである。', 'There are 5 daily practices.']],
  ['kishido', ['七つの徳と、稽古での振る舞い', 'Seven virtues, and conduct in training'], 7, [['徳：', '振る舞い：'], ['Virtue:', 'Conduct:']], ['採る徳は 7 つである。', 'The virtues adopted are 7.']],
  /* 型の譜と段の目安（2026-12-15）。型の譜は、一人型と相対型を同じ四つの欄で書く。 */
  ['kata', ['一人型の譜', 'Solo forms, beat by beat'], 5, [KATA_FIELDS.ja, KATA_FIELDS.en], ['一人型の譜は 5 本である。', 'The score has 5 solo forms.']],
  ['kata', ['相対型の譜', 'Paired forms, beat by beat'], 5, [KATA_FIELDS.ja, KATA_FIELDS.en], ['相対型の譜は 5 本である。', 'The score has 5 paired forms.']],
  ['dan', ['五つの段', 'The five stages'], 5, [['稽古すること：', '進む目安：', 'よくある崩れ：', '確かめ方：'], ['What is practised:', 'Marker for moving on:', 'Common breaks:', 'How to check:']], ['稽古の段は 5 つである。', 'There are 5 stages of training.']],
];
/* 四つの技域（2026-12-01）。どの技域も同じ五つの欄を持つ。 */
const DOMAINS = {
  ja: { heads: ['立技（崩す・入る・断つ）', '当身（打つ理）', '寝技（抑え・返し・脱け）', '組手破り'], fields: ['原理：', '要：', '誤り：', '稽古の仕方：', '上の段：'] },
  en: { heads: ['Standing techniques (unbalance, enter, cut)', 'Atemi (the reason of hitting)', 'Ground techniques (pinning, reversing, slipping out)', 'Breaking holds'], fields: ['Principle:', 'Essentials:', 'Errors:', 'How it is practised:', 'The higher layer:'] },
};
/* 体術の図（2026-12-01）。どれも build.js が数から描き、体術の頁に一度ずつ出る。 */
const FIGS = ['seichu', 'kamae', 'sabaki', 'maai', 'mitsunoma'];
/* 流の掟（2026-12-01、利用者が四字の漢文調を選んだ）。build.js の OKITE の一か所で持つ。退けた前の言い回しは、どこにも戻さない。 */
const OKITE_OLD = ['己の帝であれ', '独りで満ちよ', '開く前に測れ', '握るな、断て', '過ちを斬れ', 'emperor of yourself', 'Be whole alone', 'Measure before it opens', "Don't grip", 'not yourself', '五つの理', 'five principles'];
/* 騎士道（2026-12-01、利用者が求めた）。典拠は OpenAlex で書名と年を確かめたものだけ。DOI は書かない。 */
const KISHIDO = {
  ja: ['天機剣理流は、騎士道の精神を守ることを、稽古と振る舞いの決まりとする。', '騎士道は、武士道ではない。', 'この剣理は、騎士の系譜も、騎士道との歴史のつながりも名乗らない。',
    'この剣理は、この隔たりを認める。', 'この頁の文は、典拠の言い換えであり、典拠の文を写したものではない。', '確かめられなかった版や出版社は、書いていない。',
    '騎士道を採るのは、武を飾るためではなく、武を抑えるためである。'],
  en: ['Tenki Kenri-ryū takes the observance of the spirit of chivalry as its rule of training and conduct.',
    'Chivalry is not bushidō, and this art claims neither a knightly lineage nor any historical continuity with chivalry.', 'This art acknowledges this gap.',
    'The text of this page paraphrases its sources and copies none of their text.', 'Editions and publishers that could not be checked are not given.',
    'Chivalry is adopted not to adorn the martial but to restrain it.'],
};
const JUNGER = {
  ja: ['この剣理が引くのは、相手への敬意と、独りで立つ構えの二つだけである。', '戦争と暴力を美しく描くことは、すべて退ける。', 'この剣理は、政治の立場を取らず、どの政治の運動も支持しない。',
    'ユンガーの著作は、著作権の保護のもとにある。', 'この頁は、ユンガーの文を引かず、主題を指すだけである。', 'この頁は、その主題を指すにとどめ、作品の特定の箇所を要約しない。'],
  en: ['This art draws only two things: respect for the opponent, and the stance of standing alone.', 'This art rejects every glorification of war and violence.',
    'This art takes no political position and endorses no political movement.', "Jünger's works are protected by copyright.", "This page quotes none of Jünger's text and only points to the themes.",
    'This page only points to that theme and summarises no particular passage of the works.'],
};
const REFS = [
    "Ramon Llull, The Book of the Order of Chivalry / Llibre de l'Ordre de Cavalleria / Libro de la Orden de Caballería, ed. and trans. Antonio Cortijo Ocaña, IVITRA Research in Linguistics and Literature, 2015.",
    "Ramon Llull, The Book of the Order of Chivalry, trans. Noel Fallows, Boydell Press, 2013.",
    "Richard W. Kaeuper and Elspeth Kennedy (eds.), The Book of Chivalry of Geoffroi de Charny: Text, Context, and Translation, University of Pennsylvania Press, Philadelphia, 1996.",
    "Ernst Jünger, In Stahlgewittern, 1920.",
    "Ernst Jünger, Der Kampf als inneres Erlebnis, 1922.",
    "Ernst Jünger, Der Waldgang, 1951.",
    "Ernst Jünger, Eumeswil, 1977.",
    "Richard W. Kaeuper, Chivalry and Violence in Medieval Europe, Oxford University Press, New York, 1999.",
    "Maurice Keen, Chivalry, Yale University Press, New Haven and London, 1984.",
    "Thomas R. Nevin, Ernst Jünger and Germany: Into the Abyss, 1914–1945, 1996.",
    "Elliot Y. Neaman, A Dubious Past: Ernst Jünger and the Politics of Literature after Nazism, University of California Press, 1999.",
    "Oliver Kohns, An Aesthetics of the Unbearable: The Cult of Masculinity and the Sublime in Ernst Jünger's Der Kampf als inneres Erlebnis (Battle as an Inner Experience), Image & Narrative, 2013.",
    "Christian Sternad, Im Schlagschatten des Todes: Ernst Jüngers literarische Bewältigung der Todesnähe in den Stahlgewittern und Der Kampf als inneres Erlebnis, Oxford German Studies, 2015.",
    "James Farrugia, Sovereign Indifference: Jünger's Anarch and the Appeal of the Small, Anarchist Studies, 2016.",
    "Ulrich Fröschle, „[K]eine antirussische Absicht“: Ernst Jüngers Waldgang und das Denken der Abweichung, in Außerhalb der Norm: Zur Produktivität der Abweichung, 2016.",
    "Steven Isaac, Kaeuper, Chivalry and Violence in Medieval Europe, The Medieval Review 00.09.06, 2000.",
    "Glyn S. Burgess, Review Essay: Kaeuper, Richard W., and Elspeth Kennedy, eds. The Book of Chivalry of Geoffroi de Charny: Text, Context, and Translation, Quidditas, 1997.",
    "Michael R. Powicke, Maurice Keen. Chivalry. New Haven: Yale University Press. 1984, Albion, 1985."
];
/* 隠していないこと（2026-12-01、2026-12-03 に改めた）。書いたものがすべてで、間と機は読んだだけでは身につかない、と理論の頁が言う。
 * 「写すことが極めて難しい」は言い過ぎなので外した。 */
const COPY = {
  ja: ['この剣理が記すことが、すべてである。', '隠した教えはない。', 'ただ、間と機は、その人と相手と場面で決まるので、読んだだけでは身につかない。'],
  en: ['What this art sets down is all of it.', 'No teaching is hidden.', 'Still, distance and the moment are decided by the person, the other and the situation, so reading alone does not make them one\'s own.'],
};
/* 決まりの頁ごとに、置くと決めた文（2026-12-01 に、断りの頁を免責事項・適法性の説明・名称と権利に分けた）。 */
const PINS = {
  legal: { ja: LEGAL.ja.filter((t) => !/法令が定める称号|Web 検索|天然理心流|登録簿|名を調べ|この読みは|ただし書き/.test(t)),
    en: LEGAL.en.filter((t) => !/title set by law|web search|Tennen|register|name was searched|This reading|proviso|Article 22|Unfair Competition|neither goods/.test(t)) },
  names: { ja: ['この名乗りは、法令が定める称号ではありません。', '名を調べたのは、ほかの人の名と混同させないためです。', '2026-12-01 の Web 検索では、天機剣理流という名の流派は見つかりませんでした。',
    TENNEN.ja, '商標の登録簿は、確かめていません。', '運営者は、2026-12-01 に、登録簿を確かめないと決めました。', '天機剣理流の名を、商標として登録していません。'],
    en: ['This title is not a title set by law.', "The name was searched so as not to be confused with anyone else's name.", 'A web search on 2026-12-01 found no school named Tenki Kenri-ryū.',
      TENNEN.en, 'The trademark register has not been checked.', 'On 2026-12-01, the operator decided not to check the register.', 'The name Tenki Kenri-ryū is not registered as a trademark.'] },
  /* 参加の規程（2026-12-04、利用者が issue と Discord の参加型にした）。18 歳以上、教えない、体を動かした報告を受けない、言語モデルに渡さない。 */
  sanka: { ja: ['18 歳以上の人。', '18 歳未満だと分かったときは、その人の書き込みを消し、場から外します。', '技を教わる場でも、教える場でもありません。天機剣理流は、個人に教えず、稽古の場を開きません。',
    '体を動かして確かめた報告は、issue でも Discord でも受けません。', '会って稽古することや、人が集まることを呼びかけること。',
    '運営者は、書き込みを言語モデルに渡しません。同意があっても渡しません。', '書き込みは、書いた人の考えです。このサイトや運営者の見解ではありません。',
    '加わる人に不利になる改めは、効力を持つ日の 14 日前までに、この頁で示します。'],
    en: ['People aged 18 or over.', 'When someone turns out to be under 18, their posts are removed and they are removed from the place.',
      'It is not a place to be taught techniques, nor to teach them. Tenki Kenri-ryū teaches no individual and opens no place of training.',
      'Reports of checks made by moving the body are received neither in issues nor on Discord', 'Call for meeting to train, or for people to gather.',
      'The operator gives posts to no language model, even with consent.', 'A post is the view of the person who wrote it, not of this site or of the operator.',
      'A revision that is to the disadvantage of participants is shown on this page at least 14 days before it takes effect.'] },
  legality: { ja: ['この読みは、弁護士の確認を受けていません。', 'この頁は、運営者の理解を書いたもので、法的な助言でも保証でもありません。', '写しの無い法令は、条の名だけを挙げ、文は引きません。'],
    en: ['This reading has not been checked by a lawyer.', "This page states the operator's understanding; it is neither legal advice nor a guarantee.", 'Laws without a copy are named by article only, and their text is not quoted.'] },
  requests: { ja: ['このほかの連絡先は作りません。', '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。', 'このサイトの頁には、ほかの人が書き込む欄がありません。'],
    en: ['No other contact point is created.', 'Nothing written by anyone other than the operator is given to any language model.', 'The pages of this site have no field where others can post.'] },
};
/* 体の力に頼らない（2026-12-01）。語は、頼らないと言う決めた文の中だけに許す。 */
const GRIP = { ja: ['握力', '腕力', '筋力', '体力', '握る', '握り'], en: ['grip', 'arm strength', 'muscle strength', 'physical strength'] };
const GRIP_OK = ['生まれつきの才にも、握力・腕力・筋力にも、系譜にも、隠した教えにも拠らない。', '握力に頼らない。', '抑え・返し・脱けの三つからなり、いずれも握力や体の大きさではなく、構造と角度で行う。',
  '握力で振りほどくのではなく、姿勢と角度と時で解く。',
  'It rests neither on inborn talent, nor on grip, arm or muscle strength, nor on lineage, nor on hidden teaching.', 'It does not depend on grip strength.',
  'They consist of pinning, reversing and slipping out, each done by structure and angle, not by grip strength or body size.', 'It is not done by shaking free with grip strength but by posture, angle and timing.',
  'Cut without gripping', 'What you seize binds the hand that seizes it. Without gripping, cut with line and beat.', 'Cutting without gripping (不握而断) means that once line and time are one, cutting needs no grip.',
  'Cutting without gripping (不握而断)'];
/* 神秘に拠らない（2026-12-01）。語は、主張しない・頼らないと言う決めた文の中だけに許す。 */
const MYSTIC = { ja: ['氣', '気の力', '霊', '神秘', '秘伝', '口伝', '悟り', '奥義', '秘術', '啓示', '入信'], en: [/\bki\b/i, /mystic/i, /esoteric/i, /secret teaching/i, /enlighten/i, /revelation/i, /initiation/i, /\benergy\b/i, /spiritual power/i, /\bsecret form/i] };
const MYSTIC_OK = ['氣について、何も主張しません。肯定も否定もしません。', '運営者が稽古した合氣道の団体も、ここに含みます。', '健康・心身・霊的な面での働きを、何も主張しません。',
  'このサイトの文や図を、健康・心身・霊的な効き目の裏付けとして示し、物や役務を売ったり、契約を勧めたりすること。',
  '心法は、体術を支える心の働きであり、神秘ではなく判断である。', '心法：体術を支える心の働き。神秘ではなく、判断である。',
  'No claim is made about ki, either for or against.'];
/* 忍者らしさ・暗殺の術・大げさな言い回しを置かない（2026-12-01）。読む文（src・README・変更の記録・頁の本文）だけを見る。 */
const PLAIN = {
  忍者: { ja: ['忍者', '忍び', '忍術', '隠れ', '潜入', '潜む', '変装', '煙玉', '夜陰', '手裏剣', '苦無', '巻物', '逃げ道', '抜け道', '出口'],
    en: [/ninja/i, /stealth/i, /\bhid(e|ing)\b/i, /infiltrat/i, /disguise/i, /smoke/i, /shadow/i, /\bnight/i, /shuriken/i, /kunai/i, /scroll/i, /escape route/i, /\bexits?\b/i] },
  暗殺: { ja: ['暗殺', '刺客', '襲', '待ち伏せ', '奇襲', '仕留', '狙', '闇討ち', '不意を突く', '倒す', '制圧', '殺'],
    en: [/assassin/i, /ambush/i, /attack/i, /\bkill/i, /\btarget/i, /overpower/i, /takedown/i, /\bstrike/i] },
  大げさ: { ja: ['奥義', '秘', '禁じ手', '必殺', '極意', '究極', '漆黒', '闇', '血', '死', '魔', '覇', '宿命', '封印', '太刀'],
    en: [/ultimate/i, /deadly/i, /forbidden/i, /\bsecret/i, /\bdark/i, /blood/i, /death/i, /\bdoom/i, /\bfate/i, /sealed/i, /legendary/i, /invincible/i] },
};
/* 理念の一文は、利用者が決めた文で、太刀筋の語を持つ。 */
/* 心法を神秘でないと言う二文は、その語を打ち消すために持つ。 */
const PLAIN_OK = ['身は剣、判断は太刀筋。', '心法は、体術を支える心の働きであり、神秘ではなく判断である。', '心法：体術を支える心の働き。神秘ではなく、判断である。'];
/* 呼び方（2026-12-01）。利用者が「理主」と決め、2026-12-23 に利用者が「天機剣士」に改めた。開祖・宗主・始祖・初代・一代の呼び方は置かない。
 * 天機剣士は、名乗りの行と、その言葉を説く文と、README の一文の中だけに出る。
 * 前の呼び方（理主・Master of Reason・天機剣理流理主）は、README の改めた旨の一文と、変更の記録の前の文の中だけに残る。 */
const TITLES = { ja: ['開祖', '宗主', '始祖', '初代', '一代'], en: [/founder/i, /grand ?master/i, /headmaster/i, /patriarch/i, /first generation/i, /sole bearer/i] };
const KENSHI_OK = ['天機剣士は、天機剣理流の剣の理を稽古する者の呼び名で、位でも系譜の呼び方でもなく、受け継ぐものも渡すものもありません。', '天機剣士は、天機剣理流の剣の理を稽古する者の呼び名で、位でも系譜の呼び方でもありません。',
  '呼び名を天機剣士に改めたのは 2026-12-23 です。', '天機剣理流の天機剣士を名乗ります。', '天機剣士 根本卓哉', '名乗りは「天機剣士」です。'];
const KENSHI_EN_OK = ["Tenki Kenshi (天機剣士) is the name of one who practises the reason of the sword of Tenki Kenri-ryū; it is neither a rank nor a lineage title, and hands nothing on.",
  'the title was changed to Tenki Kenshi on 2026-12-23.', 'Tenki Kenshi of Tenki Kenri-ryū', 'The self-given name is Tenki Kenshi (天機剣士) of Tenki Kenri-ryū.'];
const OLD_OK = ['2026-12-23 に、根本卓哉が「天機剣理流理主」から改めました。', 'Takuya Nemoto changed it from Master of Reason (理主) on 2026-12-23.'];
/* 改めたことを述べる文（変更の記録とあゆみ）。 */
const CHANGE_OK = ['名乗りの呼び名を、根本卓哉が「天機剣士」に改めました。それまでは「天機剣理流理主」でした。'];
/* 変更の記録（CHANGELOG.md と、そこから作る feed.xml）の前の文。記録は書き換えないので、前の呼び方の文がそのまま残る。 */
const HISTORY_OK = ['理主は、剣理の理から作った言葉で、流派の理を担う者を指し、位でも系譜の呼び方でもなく、受け継ぐものも渡すものもありません。', '理主は、剣理の理から作った言葉で、位でも系譜の呼び方でもありません。', '天機剣理流理主'];
/* 頁に載る、言葉を説く文（日英）。 */
const KENSHI_SENT = { ja: KENSHI_OK[0], en: KENSHI_EN_OK[0] };
const HEAVEN = { ja: '天は、自分では動かせない外の条件のことで、力を持つ天や神のことではない。', en: "Heaven here means the conditions outside one's control, not heaven or a god as a power." };
const DISCLOSE = { ja: 'Claude は著者ではありません。', en: 'Claude is not an author.' };
const NOLLM = { ja: '運営者のほかの人が書いたものは、どの言語モデルにも渡しません。', en: 'Nothing written by anyone other than the operator is given to any language model.' };
/* 位と権威の語。断りの頁の、置かないと言う一文の中だけに許す。 */
const AUTH = { ja: ['宗家', '流祖', '師範', '免許皆伝', '段位', '入門', '月謝'], en: ['head of a house', 'lineage originator', 'master instructor', 'full licence', 'dan rank', 'admission', 'monthly fee'] };
const AUTH_OK = { ja: '宗家・流祖・師範・免許皆伝・段位・入門・月謝の、どれも置きません。',
  en: 'None of the following is held: head of a house, lineage originator, master instructor, full licence, dan rank, admission, monthly fee.' };
/* 借りない名：作品と実在の流派の技・流派の名の、控えめな一覧。天然理心流は、名の調べの一文の中だけに許す。
 * 柔道の技の名も借りない（2026-12-01、利用者が「柔道より弱いものを作るな」と求めたときに、名を借りずに組むと決めた）。 */
const DENY = ['飛天御剣流', '九頭龍閃', '天翔龍閃', '牙突', '北辰一刀流', '示現流', '二天一流', '柳生新陰流', '小野派一刀流', '鹿島新當流', '香取神道流', '水の呼吸', '卍解', '螺旋丸', '燕返し', '一刀両断剣',
  '背負投', '大外刈', '内股', '払腰', '体落', '巴投', '袈裟固', '横四方固', '崩し・作り・掛け',
  'Hiten Mitsurugi', 'Kuzu Ryusen', 'Amakakeru', 'Gatotsu', 'Hokushin', 'Jigen-ryu', 'Niten Ichi', 'Yagyu Shinkage', 'Bankai', 'Rasengan', 'Tsubame Gaeshi',
  'seoi nage', 'osoto gari', 'uchi mata', 'harai goshi', 'tai otoshi', 'tomoe nage', 'kesa gatame'];
/* 出してはならない語（2026-12-01、利用者が求めた）。字のまま書かない。 */
const NEVER = [
  { name: '数', re: new RegExp('(?<![0-9A-Za-z])' + cc(50, 49, 55) + '(?![0-9A-Za-z])') },
  { name: '英字の二字', re: new RegExp('(?<![A-Za-z])' + cc(73, 81) + '(?![A-Za-z])', 'i') },
  { name: '全角の二字', re: new RegExp(cc(0xff29, 0xff31), 'i') },
  { name: '四字の語', re: new RegExp(cc(0x77e5, 0x80fd, 0x6307, 0x6570)) },
  { name: '漢数字の四字', re: new RegExp(cc(0x4e8c, 0x767e, 0x5341, 0x4e03)) },
];
const COUNTS = {
  /* [頁, 節の見出し, その節の h3 の数, 文] */
  ja: [['riron', '五つの書き方と、その仕組み', 5, null], ['ryuha', '流の掟', 5, '流の掟は五箇条である。'], ['ryuha', '象徴と由来', 4, '象徴は 4 つである。']],
  en: [['riron', 'The five rules and how they work', 5, null], ['ryuha', 'The precepts of the school', 5, 'The precepts of the school are five.'], ['ryuha', 'Symbols and origins', 4, 'There are 4 symbols.']],
};
/* 散文の数で、並びの項目と比べるもの。[頁, 節の見出し, 項目の数, 文] */
const LISTS = {
  ja: [['riron', '理論の書き方', 5, null], ['taikei', '言明の種類', 5, 'この頁の文は、次の 5 種に分ける。'], ['keiko', '稽古の順', 5, '稽古の段は 5 つである。'], ['keiko', '稽古の学び方', 5, '巡りの段は 5 つである。']],
  en: [['riron', 'How the theory is written', 5, null], ['taikei', 'Kinds of statement', 5, 'The statements on this page are of the following 5 kinds.'], ['keiko', 'The order of training', 5, 'There are 5 stages of training.'], ['keiko', 'How training is learned', 5, null]],
};
const NANORI_OK = ['src/index.md', 'src/ryuha.md', 'src/index.en.md', 'src/ryuha.en.md', 'README.md', 'README.en.md', 'CHANGELOG.md', 'CITATION.cff', 'CLAUDE.md', 'build.js',
  'site/index.html', 'site/ryuha.html', 'site/index.en.html', 'site/ryuha.en.html', 'site/404.html', 'site/404.en.html', 'site/feed.xml', 'docs/legal-audit-2026-12-01.md'];

/* ---- 検査 ---- */
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const page = (x, n, lang) => x[`site/${n}${lang === 'en' ? '.en' : ''}.html`] || '';
const src = (x, n, lang) => x[`src/${n}${lang === 'en' ? '.en' : ''}.md`] || '';
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* 見出し h2 の節の中身（次の </section> まで）。札（div）は節の中に入るので、節の終わりで切る。 */
const section = (h, title) => { const m = new RegExp('<h2 id="[^"]*">' + reEsc(title) + '</h2>([\\s\\S]*?)</section>').exec(h); return m ? m[1] : null; };
function sectionH3(h, title) { const b = section(h, title); return b === null ? -1 : (b.match(/<h3 /g) || []).length; }
/* 節の中の札（h3 から次の h3 まで）ごとの、項目の字。 */
const cards = (b) => (b || '').split(/<h3 /).slice(1).map((c) => (c.match(/<li>([\s\S]*?)<\/li>/g) || []).map((v) => strip(v)));
/* 読む文：src の md、README、頁の本文（head を除く）。 */
const readable = (f, text) => /^(src\/.*\.md|README(\.en)?\.md)$/.test(f) ? text : /^site\/.*\.html$/.test(f) ? strip(text.replace(/<head>[\s\S]*?<\/head>/, '')) : null;

function checks(x, root) {
  const res = [];
  const t = (name, fn) => { let bad = []; try { bad = fn(); } catch (e) { bad = ['例外：' + e.message]; } res.push({ name, bad }); };
  const L2 = ['ja', 'en'];
  const htmlPages = () => Object.keys(x).filter((f) => /^site\/.*\.html$/.test(f));
  const langOf = (f) => (/\.en\.(html|md)$/.test(f) ? 'en' : 'ja');
  const readables = () => Object.entries(x).map(([f, text]) => [f, readable(f, text)]).filter(([, b]) => b !== null);

  t('src/ の頁が、日本語と英語でそろっている', () => PAGES.flatMap((n) => L2.filter((l) => !src(x, n, l)).map((l) => `src/${n}${l === 'en' ? '.en' : ''}.md が無い`)));
  t('site/ が、src/ と assets/ から組んだものと一字一句同じ', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tkr-build-'));
    const save = {};
    for (const f of Object.keys(x).filter((f) => f.startsWith('src/') || f.startsWith('assets/') || f === 'CHANGELOG.md' || f === 'verification/legal-matrix.json')) { save[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (save[f] !== x[f]) fs.writeFileSync(path.join(ROOT, f), x[f]); }
    try { build(out, false); } finally { for (const f of Object.keys(save)) if (save[f] !== x[f]) fs.writeFileSync(path.join(ROOT, f), save[f]); }
    const bad = [];
    const walk = (d) => fs.readdirSync(path.join(out, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    const built = walk('.').map((f) => f.replace(/^\.\//, ''));
    for (const f of built) if ((BIN.test(f) ? binKey(fs.readFileSync(path.join(out, f))) : fs.readFileSync(path.join(out, f), 'utf8')) !== x['site/' + f]) bad.push('site/' + f + ' が組んだものと違う');
    for (const f of Object.keys(x).filter((f) => f.startsWith('site/'))) if (!built.includes(f.slice(5))) bad.push(f + ' は組んだものに無い');
    fs.rmSync(out, { recursive: true, force: true });
    return bad;
  });
  t('暴力を推奨しない旨が、はじめの頁の頭・免責事項・どの頁の下の欄・README にある（日英）', () => {
    const bad = [];
    for (const lang of L2) {
      const idx = page(x, 'index', lang);
      const first = (idx.match(/<section[^>]*>[\s\S]*?<\/section>/) || [''])[0];
      if (!/class="vow"/.test(first) || !VOW[lang].every((s) => strip(first).includes(s))) bad.push(`はじめの頁（${lang}）の最初の節が暴力の断りでない`);
      const firstSrc = (src(x, 'index', lang).split(/^## /m)[1] || '');
      if (!/^(暴力を推奨しない|No encouragement of violence)\n/.test(firstSrc) || !VOW[lang].every((s) => firstSrc.includes(s))) bad.push(`src のはじめの頁（${lang}）の最初の節が暴力の断りでない`);
      if (!VOW[lang].every((s) => strip(page(x, 'legal', lang)).includes(s))) bad.push(`免責事項（${lang}）に無い`);
      for (const f of htmlPages().filter((f) => langOf(f) === lang)) {
        const foot = (x[f].match(/<footer[\s\S]*<\/footer>/) || [''])[0];
        if (!VOW[lang].every((s) => strip(foot).includes(s))) bad.push(`${f} の下の欄に無い`);
      }
      if (!VOW[lang].every((s) => (x[lang === 'ja' ? 'README.md' : 'README.en.md'] || '').includes(s))) bad.push(`README（${lang}）に無い`);
    }
    return bad;
  });
  t('同姓同名と分ける一文が、どの頁の下の欄（ORCID へのつなぎ付き）と、免責事項・名称と権利・README にある（日英）', () => {
    const bad = [];
    for (const f of htmlPages()) {
      const l = langOf(f), foot = (x[f].match(/<footer[\s\S]*<\/footer>/) || [''])[0];
      const p = (foot.match(/<p class="ident">[\s\S]*?<\/p>/) || [''])[0];
      if (strip(p) !== IDENT[l] || !p.includes(`<a href="${IDENT.href}">`)) bad.push(`${f} の下の欄`);
    }
    for (const l of L2) for (const n of ['legal', 'names', 'about']) if (!strip((page(x, n, l).match(/<main[\s\S]*<\/main>/) || [''])[0]).includes(IDENT[l])) bad.push(`${l} ${n}`);
    for (const [f, l] of [['README.md', 'ja'], ['README.en.md', 'en']]) if (!(x[f] || '').includes(IDENT[l])) bad.push(f);
    return bad;
  });
  t('位置づけ（自身の象徴としての剣をかたどったブランドで、伝統武術でも空想の設定遊びでもない）が、はじめの頁にある（日英）', () => {
    const bad = [];
    for (const l of L2) for (const s of BRAND[l]) if (!strip(page(x, 'index', l)).includes(s)) bad.push(`${l}：${s.slice(0, 16)}`);
    return bad;
  });
  t('創作武術の二文が、はじめの頁と免責事項にあり、作り話の断りがどこにも無い（日英）', () => {
    const bad = [];
    for (const l of L2) for (const n of ['index', 'legal']) for (const s of SOUSAKU[l]) if (!strip(page(x, n, l)).includes(s)) bad.push(`${l} ${n}：${s.slice(0, 14)}`);
    for (const [f, b] of readables()) {
      for (const w of FICTION.ja) if (b.includes(w)) bad.push(`${f}：${w}`);
      for (const re of FICTION.en) if (re.test(b)) bad.push(`${f}：${re.source}`);
    }
    return bad;
  });
  t('身体の知・頭脳の知は、稽古が目指すものと言う文の中だけに出て、運営者の能力を主張しない', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md' || f === 'CHANGELOG.md' || /^docs\//.test(f)) continue;
      let body = f.endsWith('.html') ? strip(text) : text; for (const ok of AIM_OK) body = body.split(ok).join('');
      for (const w of AIM_TERMS) if (body.includes(w)) bad.push(`${f}：${w}`);
    }
    for (const [f, b0] of readables()) { let b = b0; for (const ok of ABILITY_OK) b = b.split(ok).join(''); if (ABILITY.ja.test(b) || ABILITY.en.test(b)) bad.push(`${f}：能力の主張`); }
    return bad;
  });
  for (const [n, P] of Object.entries(PINS)) t(`決まりの頁（${n}）が、置くと決めた文をすべて持つ（日英）`, () => L2.flatMap((l) => P[l].filter((s) => !strip(page(x, n, l)).includes(s)).map((s) => `${l}：${s.slice(0, 20)}`)));
  t('免責事項が、安全の文をすべて持つ（日英）', () => L2.flatMap((l) => SAFETY[l].filter((s) => !strip(page(x, 'legal', l)).includes(s)).map((s) => `${l}：${s.slice(0, 18)}`)));
  t('印の画素と共有のカードがそろい、どの頁も印の四つと共有のカードを指す', () => {
    const bad = [];
    const rd = (f) => { try { return fs.readFileSync(path.join(ROOT, f)); } catch (e) { return null; } };
    const ico = rd('site/favicon.ico');
    if (!ico || ico.readUInt16LE(2) !== 1 || ico.readUInt16LE(4) !== ICONS.ico.length) bad.push('favicon.ico の頭');
    else ICONS.ico.forEach((n, k) => { const e = 6 + 16 * k, off = ico.readUInt32LE(e + 12), png = ico.subarray(off, off + ico.readUInt32LE(e + 8)); if (ico[e] !== n % 256 || png.readUInt32BE(16) !== n || png.readUInt32BE(20) !== n) bad.push(`favicon.ico の ${n}`); });
    for (const [f, n] of Object.entries(ICONS.png)) { const b = rd('site/' + f); if (!b || b.readUInt32BE(16) !== n || b.readUInt32BE(20) !== n) bad.push(f); }
    const og = rd('site/og.png');
    if (!og || og.readUInt32BE(16) !== 1200 || og.readUInt32BE(20) !== 630) bad.push('og.png の大きさ');
    else { try { if (require('zlib').inflateSync(og.subarray(og.indexOf('IDAT') + 4, og.indexOf('IEND') - 8)).length !== 630 * 1201) bad.push('og.png の中身'); } catch (e) { bad.push('og.png が解けない'); } }
    if (!x['site/og.png'] || !x['site/og.png'].startsWith('bin:')) bad.push('og.png が追われていない');
    const links = ['<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">', '<link rel="icon" href="assets/mark.svg" type="image/svg+xml">', '<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">'];
    for (const f of htmlPages()) {
      for (const l0 of links) { const l = /^site\/404/.test(f) ? l0.replace(/href="/, 'href="/') : l0; if (x[f].split(l).length !== 2) bad.push(`${f}：${l.slice(0, 40)}`); }
      for (const m of [`<meta property="og:image" content="${'https://tenki-kenri-ryu.vercel.app'}/og.png">`, '<meta name="twitter:card" content="summary_large_image">', '<meta property="og:image:alt" content="']) if (!x[f].includes(m)) bad.push(`${f}：${m.slice(0, 36)}`);
    }
    return bad;
  });
  t('はじめの頁が、断りの要点を持つ（日英）', () => L2.flatMap((l) => TOP[l].filter((s) => !strip(page(x, 'index', l)).includes(s)).map((s) => `${l}：${s.slice(0, 20)}`)));
  t('関連する著作が、はじめの頁の頭にあって独我流が先で、どの著作も対応を持ち、対応の先の名が頁にある（日英）', () => {
    const bad = [];
    for (const l of L2) {
      const h = page(x, 'index', l), main = (h.match(/<main[^>]*>([\s\S]*?)<\/main>/) || ['', ''])[1];
      const afterPlate = main.replace(/^[\s\S]*?<\/svg><\/div>\s*/, '');
      if (!/^<aside class="works"/.test(afterPlate)) bad.push(`${l}：関連する著作が頭の版のすぐ後に無い`);
      const items = (main.match(/<li class="work">[\s\S]*?<\/li>/g) || []);
      if (items.length !== WORKS.length) bad.push(`${l}：著作が ${items.length}`);
      if (!/独我流/.test(strip(items[0] || '')) && !/Dokuga/.test(strip(items[0] || '') + WORKS[0].short.en)) bad.push(`${l}：独我流が先でない`);
      if (!strip(items[0] || '').includes('10.5281/zenodo.22765695')) bad.push(`${l}：一つ目が独我流の覚書でない`);
      items.forEach((it, i) => {
        const corr = (it.match(/<p class="work-corr">([\s\S]*?)<\/p>/) || ['', ''])[1];
        const as = [...corr.matchAll(/<a href="([a-z]+(?:\.en)?\.html)#([a-z0-9-]+)">/g)];
        if (!as.length) bad.push(`${l}：${i + 1} に対応が無い`);
        for (const [, f, id] of as) if (!(x['site/' + f] || '').includes(` id="${id}"`)) bad.push(`${l}：${i + 1} の対応の先 ${f}#${id} が無い`);
      });
    }
    return bad;
  });
  /* 2026-12-16：ライセンスが、引いた条文とほかの者の文に及ばないことを、利用規約と README に置く（日英）。 */
  t('引いた条文とほかの者の文が CC BY 4.0 の外にあると、利用規約と README が言う（日英）', () => {
    const want = { ja: '法令の条文と、サービスの利用規約などほかの者の文から引いた句は、CC BY 4.0 の対象ではありません。', en: 'Phrases quoted from statutes and from the texts of others, such as the terms of the services used, are not under CC BY 4.0.' };
    const bad = [];
    for (const l of L2) {
      if (!strip(page(x, 'terms', l)).includes(want[l])) bad.push(`${l}：利用規約`);
      if (!(x[l === 'ja' ? 'README.md' : 'README.en.md'] || '').includes(want[l])) bad.push(`${l}：README`);
    }
    return bad;
  });
  t('サイトと文に出る DOI・SSRN・NDL の番号が、記録から写した一覧にある', () => {
    const allow = Object.keys(JSON.parse(x['verification/dois.json'] || '{"ids":{}}').ids), bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (!/^(site\/.*\.(html|xml)|src\/.*\.md|README(\.en)?\.md|build\.js|CITATION\.cff)$/.test(f)) continue;
      for (const m of text.matchAll(/\b10\.\d{4,9}\/[A-Za-z0-9._;()\/:-]*[A-Za-z0-9]/g)) if (!allow.includes(m[0])) bad.push(`${f}：${m[0]}`);
      for (const m of text.matchAll(/info:ndljp\/pid\/\d+/g)) if (!allow.includes(m[0])) bad.push(`${f}：${m[0]}`);
    }
    for (const w of WORKS) for (const [, id] of w.ids) if (!allow.includes(id)) bad.push('WORKS：' + id);
    return [...new Set(bad)];
  });
  t('流の掟が一つの定めから出て、四字の五箇条が、はじめの頁の額と流儀の頁の札にあり、退けた言い回しが無い', () => {
    const bad = [];
    if (OKITE.length !== 5) bad.push(`掟が ${OKITE.length}`);
    for (const o of OKITE) if ([...o.kanji].length !== 4) bad.push(`${o.kanji} が四字でない`);
    for (const l of L2) {
      const idx = page(x, 'index', l), ry = page(x, 'ryuha', l);
      const plaques = [...idx.matchAll(/<li class="plaque">[\s\S]*?<span class="okite-kanji" lang="ja">([^<]+)<\/span>/g)].map((m) => m[1]);
      if (plaques.join() !== OKITE.map((o) => o.kanji).join()) bad.push(`${l} index：額が ${plaques.join('・')}`);
      const cards_ = (ry.match(/<div class="card okite-card">/g) || []).length;
      if (cards_ !== 5) bad.push(`${l} ryuha：札が ${cards_}`);
      for (const o of OKITE) for (const w of [o.kanji, o.yomi, l === 'ja' ? o.gloss : o.en.gloss]) if (!strip(ry).includes(w)) bad.push(`${l} ryuha：${w}`);
    }
    for (const [f, b] of readables()) for (const w of OKITE_OLD) if (b.includes(w)) bad.push(`${f}：${w}`);
    return bad;
  });
  t('同じ欄の並び：基本の要・型・日々の稽古・騎士道の徳が、数を言う文と札の数と欄の並びで合う（日英）', () => {
    const bad = [];
    for (const [n, heads, k, fields, says] of STRUCT) for (const [i, l] of L2.entries()) {
      const h = page(x, n, l), b = section(h, heads[i]);
      if (b === null) { bad.push(`${l} ${n}：「${heads[i]}」が無い`); continue; }
      const cs = cards(b);
      if (cs.length !== k) bad.push(`${l} ${n} ${heads[i]}：札が ${cs.length}（${k} のはず）`);
      cs.forEach((lis, j) => { const F = fields[i]; if (lis.length < F.length || !F.every((f, q) => (lis[q] || '').startsWith(f))) bad.push(`${l} ${n} ${heads[i]} ${j + 1}：欄がそろわない`); });
      if (!strip(b).includes(says[i])) bad.push(`${l} ${n}：「${says[i]}」が無い`);
    }
    for (const l of L2) {
      const b = section(page(x, 'keiko', l), DAILY[l].head) || '';
      cards(b).forEach((lis, j) => { if (DAILY[l].nowrite.test(lis.join(' '))) bad.push(`${l}：日々の稽古 ${j + 1} が書くことか受身を求める`); });
      for (const w of DAILY[l].says) if (!strip(b).includes(w)) bad.push(`${l}：${w.slice(0, 16)}`);
    }
    return bad;
  });
  t('四つの技域が、同じ五つの欄と図を持つ（日英）', () => L2.flatMap((l) => DOMAINS[l].heads.flatMap((hd, i) => {
    const b = section(page(x, 'taijutsu', l), hd), bad = [];
    if (b === null) return [`${l}：${hd} が無い`];
    const lis = (b.match(/<li>([\s\S]*?)<\/li>/g) || []).map((v) => strip(v));
    if (lis.length !== 5 || !DOMAINS[l].fields.every((f, q) => (lis[q] || '').startsWith(f))) bad.push(`${l}：${hd} の欄`);
    if (!b.includes(`aria-labelledby="fig-${['tachiwaza', 'atemi', 'newaza', 'kumite'][i]}"`)) bad.push(`${l}：${hd} に図が無い`);
    return bad;
  })));
  t('図：体術の五つの図と、技域・型・学び方・通し・段・頁の組み・支持基底・印・あゆみの図が、決めた頁に一度ずつあり、どれも題を持つ（日英）', () => {
    const bad = [];
    const where = { taijutsu: FIGS.concat(['tachiwaza', 'atemi', 'newaza', 'kumite']), keiko: ['k1', 'k2', 'k3', 'k4', 'k5', 'p1', 'p2', 'p3', 'p4', 'p5', 'manabi'],
      kata: ['embu'], dan: ['michi'], about: ['kozo'], taikei: ['shiji'], design: ['shirushi'], ayumi: ['ayumi'] };
    for (const l of L2) {
      for (const [n, names] of Object.entries(where)) {
        const h = page(x, n, l);
        for (const f of names) { const c = h.split(`aria-labelledby="fig-${f}"`).length - 1; if (c !== 1) bad.push(`${l} ${n}：fig-${f} が ${c}`); if (!new RegExp(`<title id="fig-${f}">[^<]{20,}</title>`).test(h)) bad.push(`${l} ${n}：fig-${f} の題`); }
      }
      for (const [i, hd] of [[0, STRUCT[1][1]], [1, STRUCT[2][1]]]) {
        const b = section(page(x, 'keiko', l), hd[l === 'ja' ? 0 : 1]) || '';
        b.split(/<h3 /).slice(1).forEach((c, j) => { if (!c.includes('<figure class="fig">')) bad.push(`${l}：${hd[0]} ${j + 1} に図が無い`); });
      }
      if (!(section(page(x, 'keiko', l), l === 'ja' ? '稽古の学び方' : 'How training is learned') || '').includes('fig-manabi')) bad.push(`${l}：学び方の節に図が無い`);
    }
    return bad;
  });
  t('騎士道の頁が、決めた文と典拠の一覧を持ち、DOI を書かず、ユンガーについて戦争を美しく描くことを退け、政治の立場を取らない（日英）', () => {
    const bad = [];
    for (const l of L2) {
      const h = page(x, 'kishido', l), tx = strip(h);
      for (const s of KISHIDO[l].concat(JUNGER[l])) if (!tx.includes(s)) bad.push(`${l}：${s.slice(0, 16)}`);
      const lis = ((section(h, l === 'ja' ? '典拠' : 'Sources') || '').match(/<li>[\s\S]*?<\/li>/g) || []).map((v) => strip(v));
      if (lis.join('\n') !== REFS.join('\n')) bad.push(`${l}：典拠の一覧が決めたものと違う`);
      if (/10\.\d{4,}\/|doi\.org/i.test(h.replace(/<footer[\s\S]*<\/footer>/, ''))) bad.push(`${l}：騎士道の頁に DOI`);
      const refs = (section(h, l === 'ja' ? '典拠' : 'Sources') || '').match(/<li>/g) || [];
      if (refs.length !== 18) bad.push(`${l}：典拠の項目が ${refs.length}（18 のはず）`);
    }
    return bad;
  });
  /* 中身の頁は流として語る（2026-12-01）。運営者の語は決まりの頁と、どの頁にもある下の欄の開示だけに置く。 */
  t('中身の頁の本文が、運営者と言わず、流として語る（日英）', () => {
    const bad = [];
    for (const n of ['index', 'riron', 'taijutsu', 'keiko', 'kata', 'dan', 'ryuha', 'ayumi', 'kishido', 'yougo', 'bigaku', 'faq']) for (const l of L2) {
      const m = strip((page(x, n, l).match(/<main[\s\S]*<\/main>/) || [''])[0]);
      if (l === 'ja' ? m.includes('運営者') : /\bthe operator\b|operator's/i.test(m)) bad.push(`${l} ${n}`);
    }
    return bad;
  });
  t('段や位で強さを比べる言い回しが、読む文に無い', () => readables().filter(([, b]) => RANKCMP.ja.test(b) || RANKCMP.en.test(b)).map(([f]) => f));
  t('SNS だけは緩く運用している旨の五つの文が、免責事項にある（日英）', () => L2.flatMap((l) => SNS[l].filter((s) => !strip(page(x, 'legal', l)).includes(s)).map((s) => `${l}：${s.slice(0, 14)}`)));
  t('出してはならない語が、どのファイルにも無い（字の番号で探す）', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) for (const n of NEVER) if (n.re.test(text)) bad.push(`${f}：${n.name}`);
    return bad;
  });
  t('位と権威の語が、免責事項の一文の外に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md') continue;
      for (const l of L2) {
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
      const body = (f.endsWith('.html') ? strip(text) : text).split(TENNEN.ja).join('').split(TENNEN.en).join('');
      if (/天然理心流|Tennen Rishin/i.test(body)) bad.push(`${f}：名の調べの一文の外に天然理心流`);
    }
    return bad;
  });
  t('最強の名乗りと、研究の稿を武術の裏付けにする語が、読む文に無く、強さの意味と言葉の出所の文が理論の頁にある（日英）', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || !/^(src\/.*\.md|site\/.*\.html|README(\.en)?\.md)$/.test(f)) continue;
      const body = f.endsWith('.html') ? strip(text) : text;
      for (const w of OVERCLAIM.ja) if (body.includes(w)) bad.push(`${f}：「${w}」`);
      for (const r of OVERCLAIM.en) if (r.test(body)) bad.push(`${f}：${r}`);
    }
    for (const l of L2) for (const d of STRENGTH[l]) if (!strip(page(x, 'riron', l)).includes(d)) bad.push(`${l}：理論の頁に無い：${d.slice(0, 16)}`);
    return bad;
  });
  t('伝承の批判の節が、政治の立場を取らない文を持つ（日英）', () => L2.filter((l) => {
    const t2 = strip(page(x, 'riron', l));
    return !t2.includes(POLITICS[l]);
  }).map((l) => `${l}：政治の立場を取らない文が無い`));
  t('理論の頁が、伝承の一般だけを批判し、繋がりを断つと言う（日英）', () => L2.flatMap((l) => RIRON[l].filter((w) => !strip(page(x, 'riron', l)).includes(w)).map((w) => `${l}：${w.slice(0, 18)}`))
    .concat(L2.filter((l) => !strip(page(x, 'ryuha', l)).includes(RIRON[l][3])).map((l) => `${l}：流儀の頁に「理を同じく」が無い`)));
  t('理論の頁が、隠した教えはなく、読んだだけでは身につかないと言う（日英）', () => L2.flatMap((l) => COPY[l].filter((w) => !strip(page(x, 'riron', l)).includes(w)).map((w) => `${l}：${w.slice(0, 16)}`)));
  t('体の力に頼る語が、頼らないと言う文の外に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md' || f === 'CHANGELOG.md' || /^docs\//.test(f)) continue;
      let body = strip(text); for (const ok of GRIP_OK) body = body.split(ok).join('');
      for (const w of GRIP.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const w of GRIP.en) if (body.toLowerCase().includes(w)) bad.push(`${f}：${w}`);
    }
    return bad;
  });
  t('神秘の語が、主張しない・頼らないと言う文の外に無く、字義の天を外の条件と読む', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md' || f === 'CHANGELOG.md' || /^docs\//.test(f) || /^\.github\//.test(f) || /^(LICENSE|SECURITY)/.test(f)) continue;
      let body = strip(text); for (const ok of MYSTIC_OK) body = body.split(ok).join('');
      for (const w of MYSTIC.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const re of MYSTIC.en) if (re.test(body)) bad.push(`${f}：${re.source}`);
    }
    for (const l of L2) if (!strip(page(x, 'ryuha', l)).includes(HEAVEN[l])) bad.push(`${l}：字義に天の読みが無い`);
    return bad;
  });
  t('忍者らしさ・暗殺の術・大げさな言い回しの語が、読む文に無い', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (!/^(src\/.*\.md|README(\.en)?\.md|site\/.*\.html)$/.test(f)) continue;
      let body = f.endsWith('.html') ? strip(text.replace(/<head>[\s\S]*?<\/head>/, '')) : text;
      for (const ok of PLAIN_OK) body = body.split(ok).join('');
      body = body.replace(/Schlagschatten|Todes(nähe)?/g, '');
      for (const [kind, { ja, en }] of Object.entries(PLAIN)) {
        for (const w of ja) if (body.includes(w)) bad.push(`${f}：${kind}：${w}`);
        for (const re of en) if (re.test(body)) bad.push(`${f}：${kind}：${re.source}`);
      }
    }
    return bad;
  });
  t('開祖などの呼び方を置かず、天機剣士は名乗りとその文の中だけに出て、前の呼び方は改めた旨と記録の中だけに残る', () => {
    const bad = [];
    for (const [f, text] of Object.entries(x)) {
      if (f.startsWith('verification/') || f === 'CLAUDE.md') continue;
      const body = f.endsWith('.html') ? strip(text) : text;
      for (const w of TITLES.ja) if (body.includes(w)) bad.push(`${f}：${w}`);
      for (const re of TITLES.en) if (re.test(body)) bad.push(`${f}：${re.source}`);
      if (f.startsWith('src/') || f === 'build.js') continue;
      const hist = f === 'CHANGELOG.md' || f === 'site/feed.xml' || f === 'site/changelog.html' || f === 'site/changelog.en.html';
      let rest = body; for (const ok of CHANGE_OK.concat(KENSHI_OK, KENSHI_EN_OK, OLD_OK, hist ? HISTORY_OK : [])) rest = rest.split(ok).join('');
      if (rest.includes('天機剣士')) bad.push(`${f}：名乗りの外の天機剣士`);
      if (/tenki kenshi/i.test(rest)) bad.push(`${f}：名乗りの外の Tenki Kenshi`);
      if (rest.includes('理主')) bad.push(`${f}：前の呼び方の理主`);
      if (/master of reason/i.test(rest)) bad.push(`${f}：前の呼び方の Master of Reason`);
    }
    for (const l of L2) for (const n of ['index', 'ryuha']) if (!strip(page(x, n, l)).includes(KENSHI_SENT[l])) bad.push(`${l} ${n}：呼び方の一文が無い`);
    return bad;
  });
  t('散文の数が、見出しと項目の数と合う（定め・掟・象徴・段・巡り・頁）', () => L2.flatMap((l) => COUNTS[l].flatMap(([n, title, k, sentence]) => {
    const h = page(x, n, l), got = sectionH3(h, title);
    const bad = got === k ? [] : [`${l} ${n}：「${title}」の見出しが ${got}（${k} のはず）`];
    if (sentence && !strip(h).includes(sentence)) bad.push(`${l} ${n}：「${sentence}」が無い`);
    return bad;
  }).concat(LISTS[l].flatMap(([n, title, k, sentence]) => {
    const b = section(page(x, n, l), title), items = ((b || '').match(/<ul>([\s\S]*?)<\/ul>/) || ['', ''])[1].match(/<li>/g) || [];
    const bad = items.length === k ? [] : [`${l} ${n}：「${title}」の項目が ${items.length}（${k} のはず）`];
    if (sentence && !strip(b || '').includes(sentence)) bad.push(`${l} ${n}：「${sentence}」が無い`);
    return bad;
  }))).concat((() => {
    const n = PAGES.length;
    return (x['CHANGELOG.md'] || '').includes(`頁は日英それぞれ ${n} です。`) ? [] : [`CHANGELOG の頁の数が ${n} でない`];
  })()));
  t('日本語と英語の頁で、見出しの数がそろう', () => PAGES.flatMap((n) => ['h2', 'h3'].flatMap((h) => {
    const c = (l) => (page(x, n, l).match(new RegExp('<' + h + ' ', 'g')) || []).length;
    return c('ja') === c('en') ? [] : [`${n}：${h} が ${c('ja')} と ${c('en')}`];
  })));
  t('適法性の表：要件と、無いものと、保つ文と、条文の句が合い、句は写しの一部で、頁に出る（日英）', () => {
    const st = JSON.parse(x['verification/statutes-texts.json']), M = JSON.parse(x['verification/legal-matrix.json']), bad = [];
    const keys = ((st.source || {}).keys || []).concat((st.source || {}).terms_keys || []);
    M.laws.forEach((law, i) => {
      const tag = `${i + 1} ${law.head.ja.slice(0, 12)}`;
      for (const l of L2) {
        const h = strip(page(x, 'legality', l));
        if (!h.includes(law.head[l])) bad.push(`${tag}：${l} 見出しが頁に無い`);
        if (!(law.elements[l][law.denied])) bad.push(`${tag}：${l} 無いものが要件でない`);
        for (const b of law.by) if (!strip(page(x, b.page, l)).includes(b[l])) bad.push(`${tag}：${l} ${b.page} に「${b[l].slice(0, 14)}」が無い`);
        for (const q of law.quotes) if (!h.includes(q.text)) bad.push(`${tag}：${l} 句が頁に無い`);
      }
      if (!law.quotes.length && !(law.note && /写し/.test(law.note.ja))) bad.push(`${tag}：句も写しの無い旨も無い`);
      for (const q of law.quotes) {
        const v = (st.texts[q.key] || {})['文'] || (st.terms && st.terms[q.key] ? st.terms[q.key]['引いた句'] : null);
        if (!v) bad.push(`${tag}：写しの無い鍵 ${q.key}`);
        else if (!v.includes(q.text)) bad.push(`${tag}：${q.key} の写しに無い：${q.text.slice(0, 16)}`);
        if (!keys.includes(q.key)) bad.push(`${tag}：写しの出どころに無い ${q.key}`);
      }
    });
    if (M.laws.length < 12) bad.push(`法令が ${M.laws.length}`);
    for (const l of L2) if (/「[^」]*(第\d+条|刃物|称号)/.test(strip(page(x, 'legal', l)))) bad.push(`${l}：免責事項に条文の句`);
    return bad;
  });
  t('法令の点検の記録が、鉤括弧で引く句をどれも写しから引き、弁護士の確認を受けていないと言う', () => {
    const st = JSON.parse(x['verification/statutes-texts.json']), d = x['docs/legal-audit-2026-12-01.md'] || '', bad = [];
    if (!d) return ['記録が無い'];
    const srcs = Object.values(st.texts).map((v) => v['文']).concat(Object.values(st.terms || {}).map((v) => v['引いた句']));
    const qs = [...d.matchAll(/「([^」]+)」/g)].map((m) => m[1]);
    if (qs.length < 15) bad.push(`句が ${qs.length}`);
    for (const q of qs) if (!srcs.some((s) => s.includes(q))) bad.push('写しに無い句：' + q.slice(0, 16));
    if (!d.includes('弁護士の確認は受けていません。')) bad.push('弁護士の確認の文が無い');
    const rows = (d.match(/^\| (?!---|法令と条)[^\n]+\|$/gm) || []).length;
    if (rows !== 16) bad.push(`表の行が ${rows}（16 のはず）`);
    return bad;
  });
  t('規約の「損害について」が、法令に従う形で書かれ、全部の免除を書かない（日英）', () => L2.flatMap((l) => {
    const text = strip(page(x, 'terms', l));
    const bad = DAMAGE[l].must.filter((s) => !text.includes(s)).map((s) => `${l}：${s.slice(0, 20)}`);
    if (DAMAGE[l].never.test(text)) bad.push(`${l}：全部を免れる書き方がある`);
    return bad;
  }));
  t('経験の典拠の札が、引用の写しにある', () => {
    const q = JSON.parse(x['verification/sources.json']).quotes;
    return L2.flatMap((l) => [...src(x, 'ryuha', l).matchAll(/`((?:tkr|coi)-[a-z-]+)`/g)].map((m) => m[1]).filter((id) => !q[id]).map((id) => `${l}：${id}`));
  });
  t('名乗りが、決めた場所の外に無い', () => Object.keys(x).filter((f) => !f.startsWith('verification/') && !NANORI_OK.includes(f) && (['天機剣士 根本卓哉', '天機剣理流の天機剣士', '{{TITLE}} 根本卓哉', '天機剣理流の{{TITLE}}', '天機剣理流理主'].some((w) => x[f].includes(w)) || /(Tenki Kenshi|Master of Reason|\{\{TITLE\}\}) of Tenki Kenri/.test(x[f]))));
  t('開示と、言語モデルに渡さない旨が、どの頁にも README にもある', () => {
    const bad = [];
    for (const f of htmlPages()) { const l = langOf(f); if (!strip(x[f]).includes(DISCLOSE[l]) || !strip(x[f]).includes(NOLLM[l])) bad.push(f); }
    for (const [f, l] of [['README.md', 'ja'], ['README.en.md', 'en']]) if (!(x[f] || '').includes(DISCLOSE[l]) || !(x[f] || '').includes(NOLLM[l])) bad.push(f);
    return bad;
  });
  t('頁が外へ何も要求せず、動くスクリプトも style の属性も置かず、CSP を持ち、構造化の資料ははじめの頁だけで ORCID を指す', () => {
    const bad = [];
    for (const f of htmlPages()) {
      const h = x[f], lds = h.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || [], rest = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
      if (/<script|<style|\sstyle=|\son[a-z]+=/i.test(rest)) bad.push(`${f}：スクリプトか style`);
      const isIdx = /^site\/index(\.en)?\.html$/.test(f);
      if (lds.length !== (isIdx ? 1 : 0)) bad.push(`${f}：構造化の資料が ${lds.length}`);
      for (const ld of lds) { try { const o = JSON.parse(ld.replace(/^<script[^>]*>|<\/script>$/g, '')); const per = o['@graph'].find((g) => g['@type'] === 'Person'); if (!per || !per.sameAs.includes(IDENT.href)) bad.push(`${f}：ORCID を指さない`); } catch (e) { bad.push(`${f}：構造化の資料が読めない`); } }
      if (/<(?:link|img|iframe|source|video|audio|object|embed)\b[^>]*\s(?:src|href)="(?:https?:)?\/\//i.test(rest.replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, ''))) bad.push(`${f}：外の資源`);
      if (!h.includes(`content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"`)) bad.push(`${f}：CSP`);
    }
    const css = x['assets/style.css'] || '';
    if (/url\(|@import|@font-face/i.test(css)) bad.push('style.css：外を読む指定');
    const v = JSON.parse(x['site/vercel.json'] || '{}');
    const csp = ((v.headers || [])[0] || { headers: [] }).headers.find((h) => h.key === 'Content-Security-Policy');
    if (!csp || !/^default-src 'none';/.test(csp.value) || /unsafe/.test(csp.value)) bad.push('vercel.json：CSP');
    return bad;
  });
  t('色の組が、明るい表示と暗い表示の両方で、紙・札・地・墨の版の上で読める（WCAG の比）', () => {
    const css = x['assets/style.css'] || '';
    const block = (s) => Object.fromEntries([...s.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const light = block(css.split('@media (prefers-color-scheme: dark)')[0]);
    const dark = Object.assign({}, light, block((css.split('@media (prefers-color-scheme: dark)')[1] || '').split('}')[0] + '}'));
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
    const need = [['fg', 'bg', 7], ['fg', 'panel', 7], ['fg', 'ground', 7], ['muted', 'bg', 4.5], ['muted', 'panel', 4.5], ['muted', 'ground', 4.5], ['steel', 'bg', 4.5], ['steel', 'panel', 4.5], ['steel', 'ground', 4.5],
      ['accent', 'bg', 4.5], ['accent', 'panel', 4.5], ['accent', 'win', 3], ['fg', 'win', 4.5],
      ['plate-fg', 'plate', 7], ['plate-fg', 'plate-hi', 7], ['plate-muted', 'plate', 4.5], ['plate-muted', 'plate-hi', 4.5], ['plate-accent', 'plate', 4.5], ['plate-fg', 'plate-win', 4.5]];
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
    const vb = /<svg class="hero" viewBox="0 0 1200 ([\d.]+)"/.exec(h);
    if (!vb || Math.abs(Number(vb[1]) - 1200 / phi ** 3) > 0.002) bad.push('頭の版の高さが幅の 1/φ³ でない');
    return bad;
  });
  t('変更の知らせ（feed.xml）が、変更の記録の日ごとの節を一つずつ持ち、どの頁からも指される', () => {
    const fx = x['site/feed.xml'] || '', bad = [];
    const days = ((x['CHANGELOG.md'] || '').match(/^## \d{4}-\d{2}-\d{2}\s*$/gm) || []).length;
    const n = (fx.match(/<entry>/g) || []).length;
    if (!fx.startsWith('<?xml') || !/<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom"/.test(fx) || n !== days || n === 0) bad.push(`項目が ${n}（${days} のはず）`);
    for (const f of htmlPages()) if (!/<link rel="alternate" type="application\/atom\+xml" title="[^"]+" href="\/?feed\.xml">/.test(x[f])) bad.push(f);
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
      /* どの頁にも、値ごとにその値の meta がちょうど一つずつあり、ほかの meta は無い。値が無ければ一つも無い。 */
      const n = x[f].split('<meta name="google-site-verification"').length - 1;
      if (!Array.isArray(GSC) || n !== GSC.length || !GSC.every((v) => /^[A-Za-z0-9_-]{43}$/.test(v) && x[f].split(`<meta name="google-site-verification" content="${v}">`).length === 2)) bad.push(`${f}：Search Console の meta`);
    }
    return bad;
  });
  t('サイトの地図が、全頁を日英の組で持つ', () => {
    const sm = x['site/sitemap.xml'] || '';
    const n = (sm.match(/<loc>/g) || []).length;
    return n === PAGES.length * 2 ? [] : [`地図の頁が ${n}`];
  });
  /* 型の譜（2026-12-15）。名と順は稽古の頁と同じで、掟・基本の要・体系の言明は実在のものだけを指し、拍は（一）から順に数える。 */
  t('型の譜が、稽古の頁の型の名と順に合い、実在の掟・基本の要・体系の言明だけを指し、拍を順に数える（日英）', () => {
    const bad = [];
    const h3s = (b) => [...(b || '').matchAll(/<h3 id="[^"]*">([^<]*)<\/h3>/g)].map((m) => m[1]);
    for (const [i, l] of L2.entries()) {
      const kata = page(x, 'kata', l), keiko = page(x, 'keiko', l), taikei = page(x, 'taikei', l);
      const ess = h3s(section(page(x, 'taijutsu', l), STRUCT[0][1][i])).map((s) => s.replace(/\s*[（(].*$/, '').toLowerCase());
      if (ess.length !== 9) bad.push(`${l}：基本の要の名が ${ess.length}`);
      for (const [kHead, sHead] of [[STRUCT[5][1][i], STRUCT[1][1][i]], [STRUCT[6][1][i], STRUCT[2][1][i]]]) {
        const kb = section(kata, kHead), sb = section(keiko, sHead);
        if (h3s(kb).join('|') !== h3s(sb).join('|') || !h3s(kb).length) bad.push(`${l}：「${kHead}」の型の名と順が、稽古の頁の「${sHead}」と違う`);
        cards(kb).forEach((lis, j) => {
          const tag = `${l} ${kHead} ${j + 1}`, [ok, yo, tk, ha] = lis.map((v) => v.replace(/^[^：:]*[：:]\s*/, ''));
          const om = l === 'ja' ? /^([一二三四五])、(\S{4})。/.exec(ok || '') : /^(\d), (\S{4}) \(/.exec(ok || '');
          const k = om ? (l === 'ja' ? OKITE.findIndex((o) => o.no === om[1]) : Number(om[1]) - 1) : -1;
          if (!om || !OKITE[k] || OKITE[k].kanji !== om[2]) bad.push(`${tag}：掟が流の掟と合わない`);
          const names = (yo || '').split(l === 'ja' ? '。' : '.')[0].split(l === 'ja' ? '・' : ', ').map((s) => s.trim().toLowerCase());
          for (const nm of names) if (!ess.includes(nm)) bad.push(`${tag}：基本の要に無い「${nm}」`);
          const ids = (tk || '').match(/\b[DPTHN]\d+\b/g) || [];
          if (!ids.length && !(tk || '').includes(l === 'ja' ? '模型の外にある' : 'outside the model')) bad.push(`${tag}：体系の言明も、模型の外とも言わない`);
          for (const id of ids) if (!new RegExp(`(<li>|<h3 id="[^"]*">)${id} `).test(taikei)) bad.push(`${tag}：体系の頁に無い ${id}`);
          const beats = [...(ha || '').matchAll(l === 'ja' ? /(?:^|。)（([一二三四五六七八九])）/g : /(?:^|\. )\((\d)\) [A-Z]/g)].map((m) => (l === 'ja' ? '一二三四五六七八九'.indexOf(m[1]) + 1 : Number(m[1])));
          if (!beats.length || beats.some((v, q) => v !== q + 1)) bad.push(`${tag}：拍が（一）から順でない`);
        });
      }
    }
    return bad;
  });
  /* 段の目安（2026-12-15）。段の名と順は、稽古の頁の稽古の順と同じ。 */
  t('段の目安の段の名と順が、稽古の頁の稽古の順と合う（日英）', () => L2.flatMap((l, i) => {
    const want = (((section(page(x, 'keiko', l), LISTS[l][2][1]) || '').match(/<ul>([\s\S]*?)<\/ul>/) || ['', ''])[1].match(/<li>[\s\S]*?<\/li>/g) || []).map((v) => strip(v).split(/[：:]/)[0]);
    const got = [...(section(page(x, 'dan', l), STRUCT[7][1][i]) || '').matchAll(/<h3 id="[^"]*">([^<]*)<\/h3>/g)].map((m) => m[1]);
    return want.length === 5 && want.join('|') === got.join('|') ? [] : [`${l}：段の目安が ${got.join('・')}、稽古の順が ${want.join('・')}`];
  }));
  /* あゆみ（2026-12-15）。年表の日は、変更の記録に節のある日か、名が記録に出た日だけ。日は古い順で重ならず、図の点も同じ数。 */
  t('あゆみの年表の日が、変更の記録の節の日か名が記録に出た日で、古い順に重ならず、図の点と同じ数である（日英）', () => {
    const bad = [], days = ((x['CHANGELOG.md'] || '').match(/^## (\d{4}-\d{2}-\d{2})\s*$/gm) || []).map((s) => s.slice(3, 13));
    for (const l of L2) {
      const h = page(x, 'ayumi', l), list = (h.match(/<ol class="ayumi">[\s\S]*?<\/ol>/) || [''])[0];
      const ds = [...list.matchAll(/<li><time datetime="(\d{4}-\d{2}-\d{2})">\1<\/time><span>(?:[^<]|<span lang="ja">[^<]+<\/span>){8,}<\/span><\/li>/g)].map((m) => m[1]);
      if (!ds.length || ds.length !== (list.match(/<li>/g) || []).length) bad.push(`${l}：年表の項目の形が崩れている`);
      if (ds.join() !== AYUMI.map((a) => a.date).join()) bad.push(`${l}：年表が AYUMI と違う`);
      ds.forEach((d, k) => { if (k && !(d > ds[k - 1])) bad.push(`${l}：${d} が古い順でない`); if (!days.includes(d) && !(d === NAME_DAY && strip(page(x, 'ryuha', l)).includes(NAME_DAY))) bad.push(`${l}：${d} は変更の記録の日でも、名が記録に出た日でもない`); });
      const fig = (h.match(/<svg class="fig-svg"[^>]*aria-labelledby="fig-ayumi">[\s\S]*?<\/svg>/) || [''])[0];
      const nodes = (fig.match(/<circle class="fig-node"/g) || []).length;
      if (nodes !== ds.length) bad.push(`${l}：図の点が ${nodes}（${ds.length} のはず）`);
    }
    return bad;
  });
  /* オフィシャルファンクラブの案（2026-12-15）。いまは募らないと頭の節で言い、様式も送る道も持たず、どの頁の下の欄からも開け、数は参加の規程と同じ。 */
  t('ファンクラブの案が、いまは会員を募らないと頭の節で言い、様式も送る道も持たず、はじめの頁・適法性・個人情報も募らないと言う（日英）', () => {
    const bad = [];
    for (const l of L2) {
      const F = FANCLUB[l], h = page(x, 'fanclub', l), main = (h.match(/<main[\s\S]*<\/main>/) || [''])[0];
      const first = (main.match(/<section[^>]*>[\s\S]*?<\/section>/) || [''])[0];
      if (!first.includes(`>${F.head}</h2>`) || !strip(first).includes(F.says[0])) bad.push(`${l}：頭の節が「${F.head}」でないか、募らない旨が無い`);
      for (const s of F.says) if (!strip(main).includes(s)) bad.push(`${l}：${s.slice(0, 16)}`);
      if (/<(form|input|textarea|select|button)\b|mailto:|href="https?:\/\/(?!github\.com\/cpsbvbng26-dotcom\/|orcid\.org\/)/i.test(main)) bad.push(`${l}：案の頁に様式か外へ送る道がある`);
      if (!strip(page(x, 'index', l)).includes(F.index)) bad.push(`${l}：はじめの頁に募らない旨が無い`);
      for (const [n, s] of Object.entries(F.pointers)) if (!strip(page(x, n, l)).includes(s)) bad.push(`${l}：${n} に案を指す文が無い`);
      const sk = strip(page(x, 'sanka', l)), tx = strip(main);
      for (const re of [l === 'ja' ? /(\d+) 歳以上/ : /aged (\d+) or over/, l === 'ja' ? /(\d+) 日前/ : /at least (\d+) days/]) {
        const a = re.exec(tx), b = re.exec(sk);
        if (!a || !b || a[1] !== b[1]) bad.push(`${l}：案の数（${a ? a[1] : '無し'}）が参加の規程（${b ? b[1] : '無し'}）と違う`);
      }
    }
    for (const f of htmlPages()) { const foot = (x[f].match(/<footer[\s\S]*<\/footer>/) || [''])[0]; if (!/href="\/?fanclub(\.en)?\.html"/.test(foot)) bad.push(`${f}：下の欄に案へのつなぎが無い`); }
    return bad;
  });
  /* 表（2026-12-15）。「|」の行が段落のまま出ていたので、表として組む。記号のままの表を残さない。 */
  t('表が表として組まれ、記号のままの表がどの頁にも無く、はじめの頁の位置づけの表が日英で同じ形を持つ', () => {
    const bad = [];
    for (const f of htmlPages()) if (/<p>\|/.test(x[f])) bad.push(`${f}：記号のままの表`);
    const shape = (l) => { const tb = ((section(page(x, 'index', l), l === 'ja' ? '位置づけ' : 'Where this stands') || '').match(/<table>[\s\S]*?<\/table>/) || [''])[0];
      return [(tb.match(/<th scope="col">/g) || []).length, (tb.match(/<th scope="row">/g) || []).length, (tb.match(/<td>/g) || []).length]; };
    const [a, b] = L2.map(shape);
    if (!a[0] || a.join() !== b.join() || a[2] !== a[1] * (a[0] - 1)) bad.push(`位置づけの表の形：${a.join('・')} と ${b.join('・')}`);
    /* 表の題と、横に送れる囲み（2026-12-15）。どの表も caption を持ち、囲みはキーボードで着けて、その題を名にする。 */
    for (const f of htmlPages()) {
      const n = (x[f].match(/<table>/g) || []).length;
      const ok = [...x[f].matchAll(/<div class="table-wrap" role="region" tabindex="0" aria-labelledby="([^"]+)"><table><caption id="([^"]+)">([^<]+|<[^>]+>)+?<\/caption>/g)].filter((m) => m[1] === m[2]).length;
      if (ok !== n || (x[f].match(/class="table-wrap"/g) || []).length !== n) bad.push(`${f}：表 ${n} のうち、題と着ける囲みを持つのは ${ok}`);
    }
    return bad;
  });
  /* 英語の頁の日本語（2026-12-15）。本文の日本語の字は、どれも lang="ja" の要素の中にある。図の svg の題は、要素を分けられないので除く。 */
  t('英語の頁の本文に出る日本語の字が、どれも lang="ja" の中にある', () => {
    const bad = [];
    for (const f of htmlPages().filter((f) => langOf(f) === 'en')) {
      let m = (x[f].match(/<main[\s\S]*<\/main>/) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
      for (let k = 0; k < 3; k++) m = m.replace(/<(\w+)\b[^>]*\blang="ja"[^>]*>[\s\S]*?<\/\1>/g, '');
      const left = strip(m).match(/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]+/gu);
      if (left) bad.push(`${f}：${left.slice(0, 3).join('、')}`);
    }
    return bad;
  });
  /* 頁の中のつなぎ（2026-12-15）。「頁.html#名」と「#名」の先の名が、その頁に実在する。 */
  t('頁と頁をつなぐ道の先の頁と名が、どれも実在する', () => {
    const bad = [];
    for (const f of htmlPages()) for (const [, pg, id] of x[f].matchAll(/href="\/?((?:[a-z0-9-]+(?:\.en)?\.html)?)(?:#([^"]+))?"/g)) {
      const target = pg ? 'site/' + pg : f;
      if (pg && !x[target]) { bad.push(`${f}：${pg} が無い`); continue; }
      if (id && !(x[target] || '').includes(` id="${id}"`)) bad.push(`${f}：${pg}#${id} の名が無い`);
    }
    return [...new Set(bad)];
  });
  /* 印の窓の帯（2026-12-15）。意匠の頁が言う帯の両端（S/φ − 4 と 2S/3 + 4）が、印のファイルの帯と合う。頭の絵の窓（1/φ と 2/3）とは別のもの。 */
  t('意匠の頁が言う印の窓の帯の両端が、印のファイルの帯と合い、頭の絵の窓と分けて書かれる（日英）', () => {
    const bad = [], S = 64, phi = (1 + Math.sqrt(5)) / 2;
    const r = /<rect x="([\d.]+)" y="8" width="([\d.]+)" height="48" fill="#3b4b5c"\/>/.exec(x['site/assets/mark.svg'] || '');
    if (!r) bad.push('印のファイルに帯が無い');
    else {
      if (Math.abs(Number(r[1]) - (S / phi - 4)) > 0.002) bad.push(`帯の左の端が ${r[1]}（S/φ − 4 のはず）`);
      if (Math.abs(Number(r[1]) + Number(r[2]) - ((2 * S) / 3 + 4)) > 0.003) bad.push(`帯の右の端が ${Number(r[1]) + Number(r[2])}（2S/3 + 4 のはず）`);
    }
    const says = { ja: ['頭の絵の窓の両端は 1/φ と 2/3 で、', '一辺 S の印の上で、帯は S/φ − 4 から 2S/3 + 4 までです。'],
      en: ['In the header picture, the ends of the window are 1/φ and 2/3,', 'On a mark of side S, the band runs from S/φ − 4 to 2S/3 + 4.'] };
    for (const l of L2) for (const w of says[l]) if (!strip(page(x, 'design', l)).includes(w)) bad.push(`${l}：${w.slice(0, 20)}`);
    return bad;
  });
  /* 名が最初に記録に出た所（2026-12-15 に直した）。最初の記録は、cpsbvbng26-dotcom の独我流の頁（コミット b64d37c、2026-09-15 の日本時間）。
   * solitary-school の CLAUDE.md は、日本時間で翌日の 2026-09-16（コミット 68c86e6）から。流儀・名称と権利・README・あゆみの年表がそろう。 */
  t('名が最初に記録に出た所が、独我流の頁（cpsbvbng26-dotcom、b64d37c）で、solitary-school の CLAUDE.md は翌日（68c86e6）からと、流儀・名称と権利・README・あゆみがそろって言う（日英）', () => {
    const bad = [], first = ['cpsbvbng26-dotcom', 'notes/solitary-school.html', 'b64d37c', '独我流 —— 天機剣理流格闘術'], next = ['2026-09-16', '68c86e6'];
    const texts = [];
    for (const l of L2) { texts.push([`${l} ryuha`, strip(page(x, 'ryuha', l)), true], [`${l} names`, strip(page(x, 'names', l)), true], [`${l} ayumi`, strip((page(x, 'ayumi', l).match(/<ol class="ayumi">[\s\S]*?<\/li>/) || [''])[0]), false]); }
    texts.push(['README.md', x['README.md'] || '', true], ['README.en.md', x['README.en.md'] || '', true]);
    for (const [k, body, both] of texts) {
      for (const w of first) if (!body.includes(w)) bad.push(`${k}：「${w}」が無い`);
      if (both) for (const w of next) if (!body.includes(w)) bad.push(`${k}：「${w}」が無い`);
      if (/solitary-school の CLAUDE\.md の冒頭に、「/.test(body) || /CLAUDE\.md of the solitary-school repository, the words/.test(body)) bad.push(`${k}：solitary-school の CLAUDE.md を最初の記録とする古い言い方`);
    }
    return bad;
  });
  /* 本の形の PDF（2026-12-15）。サイトに公開した日の姿を記録する一次資料。tools/book.js が組み、build.js が site/book/ へ写す。
   * 控え（book/book.json）の SHA-256 と同じバイトで、今の src/ から組む本の HTML が控えと同じ（古くなっていない）こと。
   * このサイトについての頁から指され、そこに書いた版と日が本と控えと同じこと。字（pdftotext）に、奥付の欄・資料について・断り・安全・開示があり、
   * 名乗りの呼び方が無く、奥付に DOI も所属も仮の字も無いこと。 */
  t('本の形の PDF が、控えと同じバイトで今の src/ から組んだ中身を持ち、このサイトについての頁から版と日をそろえて指され、奥付・資料について・断り・安全・開示を持ち、名乗りの呼び方を持たない（日英）', () => {
    const bad = [], N = (v) => String(v).replace(/[\s\-‐]+/g, '');
    let rec = null;
    try { rec = JSON.parse(x['book/book.json']); } catch (e) { return ['book/book.json が読めない']; }
    if (!/^[0-9a-f]{40}$/.test(String(rec.commit))) bad.push('控えにもとのコミットの完全な hash が無い');
    /* もとのコミットが手元の履歴にあれば、本の入力がそのコミットと今とで同じこと（浅い取り寄せで無いときは比べない）。 */
    else {
      let have = true;
      try { execFileSync('git', ['cat-file', '-e', rec.commit + '^{commit}'], { cwd: root, stdio: 'ignore' }); } catch (e) { have = false; }
      if (have) { try { execFileSync('git', ['diff', '--quiet', rec.commit, '--', ...BOOKJS.INPUTS], { cwd: root, stdio: 'ignore' }); } catch (e) { bad.push('本の入力が、控えのもとのコミットと今とで違う'); } }
    }
    const keyOf = (hex) => 'bin:' + String(hex).replace(/[0-9a-f]/g, (h) => 'abcdefghijklmnop'[parseInt(h, 16)]);
    const w = BOOKJS.W, B0 = BOOKJS.BOOK;
    BOOK_FILES.forEach((file, i) => {
      const l = L2[i], e = (rec.editions || {})[l] || {}, site = 'site/book/' + file, own = 'book/' + file;
      if (!x[own] || !x[site]) { bad.push(`${l}：${own} か ${site} が無い`); return; }
      if (x[own] !== x[site] || x[site] !== keyOf(e.pdf_sha256)) bad.push(`${l}：${site} が控えの SHA-256 と違う`);
      if (e.edition !== B0.edition || e.date !== B0.date || e.file !== own) bad.push(`${l}：控えの版・日・道が tools/book.js と違う`);
      try { if (BOOKJS.sha256(BOOKJS.html(l, rec.commit)) !== e.source_sha256) bad.push(`${l}：本が今の src/ から組んだものと違う（版を上げて node tools/book.js で組み直す）`); } catch (err) { bad.push(`${l}：本の HTML が組めない：${err.message}`); }
      /* このサイトについての頁から、版と日を添えて指す。 */
      const about = page(x, 'about', l), re = l === 'ja' ? /第(\d+)版、(\d{4}-\d{2}-\d{2})、PDF/ : /Edition (\d+), (\d{4}-\d{2}-\d{2}), PDF/;
      const a = new RegExp(`<a href="book/${reEsc(file)}">([\\s\\S]*?)</a>`).exec(about), m = a && re.exec(strip(a[1]));
      if (!a) bad.push(`${l}：このサイトについての頁から ${file} を指していない`);
      else if (!m || Number(m[1]) !== B0.edition || m[2] !== B0.date) bad.push(`${l}：このサイトについての頁の版と日が、本の版と日と違う`);
      /* 字 */
      const raw = (x[PDFTEXT] || {})[site];
      if (typeof raw !== 'string' || !raw.trim()) { bad.push(`${l}：${site} の字が読めない（pdftotext が要る）`); return; }
      const pages = raw.split('\f').filter((v, k, all) => k < all.length - 1 || v.trim()), txt = N(raw), last = N(pages[pages.length - 1] || '');
      if (pages.length !== e.pages) bad.push(`${l}：頁が ${pages.length}（控えは ${e.pages}）`);
      const W0 = w[l], T0 = l === 'ja' ? '天機剣理流' : 'Tenki Kenri-ryū', author = W0.author;
      const fields = [[W0.fields[0], T0], [W0.fields[1], author], [W0.fields[2], author], [W0.fields[3], B0.date], [W0.fields[4], W0.edition(B0.edition)],
        [W0.fields[5], 'https://tenki-kenri-ryu.vercel.app'], [W0.fields[6], l === 'ja' ? '文と図は CC BY 4.0、コードは MIT です。' : 'Text and figures under CC BY 4.0; code under the MIT licence.'],
        [W0.fields[7], 'https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu'], [W0.fields[8], rec.commit]];
      for (const [k, v] of fields) if (!last.includes(N(k)) || !last.includes(N(v))) bad.push(`${l}：奥付に「${k}」か「${String(v).slice(0, 24)}」が無い`);
      const source = N(W0.sourceHead + W0.source(B0.date, 'https://tenki-kenri-ryu.vercel.app', 'https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu', rec.commit));
      if (!last.includes(source)) bad.push(`${l}：奥付に資料についての注が無い`);
      if (!N(pages[0] || '').includes(source)) bad.push(`${l}：表紙に資料についての注が無い`);
      for (const s0 of [T0, author, W0.edition(B0.edition), B0.date]) if (!N(pages[0] || '').includes(N(s0))) bad.push(`${l}：表紙に「${s0}」が無い`);
      if (!N(pages[2] || '').startsWith(N(W0.toc))) bad.push(`${l}：三頁目が目次でない`);
      for (const s0 of VOW[l].concat(SOUSAKU[l], [LEGAL[l][0]], SAFETY[l], [W0.disclose])) if (!txt.includes(N(s0))) bad.push(`${l}：「${s0.slice(0, 20)}」が無い`);
      if (/天機剣士|理主|tenki kenshi|master of reason/i.test(raw)) bad.push(`${l}：名乗りの呼び方がある`);
      if (/\b10\.\d{4,9}\//.test(pages[pages.length - 1] || '')) bad.push(`${l}：奥付に DOI がある`);
      if (/XXX|TODO|未定|大学|University|Institute|研究所/i.test(pages[pages.length - 1] || '')) bad.push(`${l}：奥付に仮の字か所属がある`);
      if (/(?<![\d-])000(?![\d-])/.test(pages[2] || '')) bad.push(`${l}：目次に仮の頁の番号が残る`);
      /* 相対型（2026-12-15、利用者が決めた）。拍と運びと、そのほか外した欄と図の題は、本の字に無い。名と安全の欄と、外した旨の注はある。 */
      if (!txt.includes(N(BOOKJS.PAIRED_NOTE[l]))) bad.push(`${l}：相対型を外した旨の注が無い`);
      for (const [n, [head, keep]] of Object.entries(BOOKJS.PAIRED).map(([n, v]) => [n, v[l]])) {
        const sec = ((src(x, n, l).split(new RegExp('^## ' + reEsc(head) + '\\s*(?:\\{#[a-z0-9-]+\\})?$', 'm'))[1] || '').split(/^## /m)[0]);
        if (!sec) { bad.push(`${l}：${n} に「${head}」の節が無い`); continue; }
        const items = [...sec.matchAll(/^- ([^：:]+)[：:]\s*(.+)$/gm)];
        const gone = items.filter((m) => !keep.includes(m[1])), kept = items.filter((m) => keep.includes(m[1]));
        if (!gone.length || !kept.length) bad.push(`${l}：${n} の相対型の欄が読めない`);
        for (const m of gone) if (txt.includes(N(m[2]))) bad.push(`${l}：${n} の相対型の「${m[1]}」の欄が本にある：${m[2].slice(0, 16)}`);
        for (const m of kept) if (!txt.includes(N(m[2]))) bad.push(`${l}：${n} の相対型の「${m[1]}」の欄が本に無い：${m[2].slice(0, 16)}`);
        for (const h of sec.match(/^### .+$/gm) || []) if (!txt.includes(N(h.slice(4)))) bad.push(`${l}：相対型の名「${h.slice(4)}」が本に無い`);
      }
      for (const f of ['p1', 'p2', 'p3', 'p4', 'p5']) if (txt.includes(N(PLAN[f].cap[l]))) bad.push(`${l}：相対型の図 ${f} が本にある`);
      const allow = Object.keys(JSON.parse(x['verification/dois.json'] || '{"ids":{}}').ids);
      for (const d of raw.match(/\b10\.\d{4,9}\/[A-Za-z0-9._;()\/:-]*[A-Za-z0-9]/g) || []) if (!allow.includes(d)) bad.push(`${l}：記録に無い番号 ${d}`);
    });
    const v = JSON.parse(x['site/vercel.json'] || '{}'), r2 = (v.headers || []).find((h) => h.source === '/book/(.*)');
    if (!r2 || !r2.headers.some((h) => h.key === 'Content-Disposition' && h.value === 'attachment')) bad.push('vercel.json：本の PDF を保存させる見出しが無い');
    return bad;
  });
  /* 機械検証の範囲（2026-12-23、利用者が求めた）。はじめにの頁と README の Lean の節の頭に、確かめたことと確かめていないことを対にして、同じ文で置く。
   * 並びは lean/ にある定理と check_lean.js が確かめることだけ。並びの数は、lean/TenkiKenriRyu/Chronology.lean の表と定理から数え直す。 */
  t('機械検証の範囲が、はじめにの頁と README で同じ文の対になり、並びの数が Lean の表と定理に合う（日英）', () => {
    const bad = [];
    const SCOPE = { ja: "確かめた範囲は、定義と前提からの含意、反例の模型、条件が同時に成り立つこと（無矛盾性）、日付と数の整合までです。\n条件や年表の中身が真であることは示していません。査読でも認可でもありません。\nビルドは通ります。sorry・admit・独自の axiom は 0 件です。push と PR のたびに、CI が組み直して確かめます。\n\n確かめたこと：\n\n- 稿の表 2：10 行のどれもが 2026 年の正しい日付と時刻で、時の順に狭義に並ぶ\n- 稿の表 2：名の初出（2026-09-15 17:01:02）が、ほかのすべての行より前にある。初出から、創作武術の名として立てた日（2026-12-01）まで 77 日\n- 稿の表 2 の件数：8 行の和が 171、表の外の 3 日を足して 180。足し算だけ\n- 稿の 3.2 節：二つのコミットの UTC の時刻を日本時間に直すと、2026-09-15 と 2026-09-16 になる\n- サイトの条件：創作武術であること、暴力を推奨しないこと、系譜・流派との関係・位と免状・会員の募集・費用・継承・実の刃物が無いことは、同時に成り立ち、どの欄の値も一つに決める\n- サイトの条件：系譜の条件を除くと、残りの八つでは系譜の主張を除けない\n- 年表と系譜：同じ年表で、系譜を主張する世界としない世界がある。来歴は系譜ではない\n- 年表と履歴：このリポジトリの 8 行は、git の履歴の、その日のコミットの数・最初のコミット・時刻と同じ。これは Lean の外で、`verification/check_lean.js` が確かめる\n\n確かめていないこと：\n\n- 年表のもとになった記録が本物であること。git の履歴は、確かめの前提であって、確かめの対象ではない\n- ほかのリポジトリの 2 行の履歴。複製が隣にあるときだけ確かめ、CI では確かめない\n- 頁が条件を守っていること。これは Lean ではなく、`verification/check.js` が頁の文と語で確かめる\n- 理論と体系の頁の命題。Lean に写したのは、年表と条件だけ\n- 技と稽古が武術として効くこと。伝統武術との比べ", en: "What is checked reaches implications from the definitions and premises, countermodels, that the conditions hold together (consistency), and the agreement of dates and numbers.\nIt does not show that the conditions or the chronology are true. It is neither a peer review nor an approval.\nThe build passes. There are 0 sorry, admit or own axioms. On every push and pull request, CI builds it again and checks it.\n\nChecked:\n\n- Table 2 of the paper: every one of the 10 rows is a valid date and time of 2026, and the rows are in strictly increasing order of time\n- Table 2 of the paper: the first appearance of the name (2026-09-15 17:01:02) comes before every other row, and 77 days pass from it to the day the name was set up as a creative martial art (2026-12-01)\n- Counts of table 2: the 8 rows add to 171, and to 180 with the 3 days outside the table. Sums only\n- Section 3.2 of the paper: the UTC times of the two commits fall on 2026-09-15 and 2026-09-16 in Japan time\n- Conditions of the site: being a creative martial art, not recommending violence, and having no lineage, no tie to a school, no ranks or licences, no recruiting of members, no fees, no succession and no real blade hold together, and fix the value of every field\n- Conditions of the site: without the lineage condition, the other eight do not exclude a claim of lineage\n- Chronology and lineage: with the same chronology, one world claims a lineage and another does not. Provenance is not lineage\n- Chronology and history: the 8 rows of this repository match the number of commits of the day, the first commit and its time in the git history. This is checked outside Lean, by `verification/check_lean.js`\n\nNot checked:\n\n- That the records behind the chronology are authentic. The git history is a premise of the check, not its object\n- The history of the 2 rows in other repositories. They are checked only when their clones sit next to this one, and not in CI\n- That the pages keep the conditions. This is checked by `verification/check.js`, by the words of the pages, not by Lean\n- The propositions of the theory and system pages. Only the chronology and the conditions are written in Lean\n- That the techniques and the training work as a martial art, or any comparison with traditional martial arts" };
    for (const [f, l] of [['src/index.md', 'ja'], ['README.md', 'ja'], ['src/index.en.md', 'en'], ['README.en.md', 'en']]) if (!String(x[f] || '').includes(SCOPE[l])) bad.push(f + '：確かめたことと確かめていないことの対が、決めた文と違う');
    if (!String(x['src/index.md'] || '').includes('\n## 機械検証の範囲\n\n頭と上の断りに書いた条件を、稿の年表とともに Lean 4 で書き、機械で確かめています。\n')) bad.push('src/index.md：節の頭が、断りの条件へつながない');
    if (!String(x['src/index.en.md'] || '').includes('\n## The range of the machine check\n\nThe conditions written in the notices at the head and above are written in Lean 4, together with the chronology of the paper, and checked by machine.\n')) bad.push('src/index.en.md：節の頭が、断りの条件へつながない');
    if (!/<h2[^>]*>機械検証の範囲<\/h2>/.test(x['site/index.html'] || '') || !/<h2[^>]*>The range of the machine check<\/h2>/.test(x['site/index.en.html'] || '')) bad.push('はじめにの頁に、機械検証の範囲の節が出ていない');
    const lean = String(x['lean/TenkiKenriRyu/Chronology.lean'] || '');
    const tab = (/def table : List Row := firstRow :: \[([\s\S]*?)\n\]/.exec(lean) || [, ''])[1];
    const rows = 1 + (tab.match(/⟨\d+, \d+, hms /g) || []).length;
    const here = (tab.match(/\.tenki,/g) || []).length;
    const sum = (tab.match(/some (\d+)/g) || []).reduce((a, m) => a + Number(m.slice(5)), 0);
    const ct = (/theorem counts_total :\s*\(table\.filterMap Row\.count\)\.sum = (\d+) ∧ \(table\.filterMap Row\.count\)\.sum((?: \+ \d+)+) = (\d+)/.exec(lean) || []);
    const outside = ct[2] ? ct[2].trim().split('+').filter((v) => v.trim()).length : -1;
    const fg = /theorem founding_gap : dayOfYear (\d+) (\d+) - dayOfYear (\d+) (\d+) = (\d+)/.exec(lean) || [];
    const gap = fg[0] ? (Date.UTC(2026, fg[1] - 1, +fg[2]) - Date.UTC(2026, fg[3] - 1, +fg[4])) / 864e5 : -1;
    if (Number(ct[1]) !== sum || gap !== Number(fg[5])) bad.push('Chronology.lean：表の件数の和か、日の差が、定理の数と合わない');
    const want = { ja: [rows + ' 行のどれもが', here + ' 行の和が ' + sum + '、表の外の ' + outside + ' 日を足して ' + ct[3] + '。', 'まで ' + gap + ' 日', 'このリポジトリの ' + here + ' 行は', 'ほかのリポジトリの ' + (rows - here) + ' 行の履歴'],
      en: ['every one of the ' + rows + ' rows', 'the ' + here + ' rows add to ' + sum + ', and to ' + ct[3] + ' with the ' + outside + ' days outside the table', 'and ' + gap + ' days pass', 'the ' + here + ' rows of this repository', 'The history of the ' + (rows - here) + ' rows in other repositories'] };
    for (const l of L2) for (const w of want[l]) if (!SCOPE[l].includes(w)) bad.push(l + '：機械検証の範囲の数「' + w + '」が、Lean の表と定理から数えたものと合わない');
    if (!(rows === 10 && here === 8 && outside === 3)) bad.push('Chronology.lean の表が、10 行・このリポジトリの 8 行・表の外の 3 日でない（' + rows + '・' + here + '・' + outside + '）');
    return bad;
  });
  /* Software Heritage の保存（2026-12-23）。README の日英が同じスナップショットと main を挙げ、main はこのリポジトリの履歴にあるコミットであること。 */
  t('README の保存の節が、日英で同じスナップショットと main を挙げ、main が履歴にある', () => {
    const bad = [];
    const ids = (f) => { const sec = (String(x[f] || '').split(/\n## (?:保存|Preservation)\n/)[1] || '').split('\n## ')[0]; return [(/`swh:1:snp:([0-9a-f]{40})`/.exec(sec) || [])[1], (/`swh:1:rev:([0-9a-f]{40})`/.exec(sec) || [])[1]]; };
    const [ja, en] = [ids('README.md'), ids('README.en.md')];
    if (!ja[0] || !ja[1] || ja.join() !== en.join()) bad.push('保存の節：日英のスナップショットか main が無いか、食い違う');
    else { try { require('child_process').execFileSync('git', ['cat-file', '-e', ja[1] + '^{commit}'], { cwd: root, stdio: 'ignore' }); } catch (e) { bad.push('保存の節：main ' + ja[1].slice(0, 7) + ' が履歴に無い'); } }
    return bad;
  });
  /* はじめにの頁の二つの部品（2026-12-24）。二つの並びは二枚の札に、頁の並びは目次に組まれること。 */
  t('はじめにの頁で、機械検証の範囲が二枚の札に、頁の並びが目次に組まれる（日英）', () => {
    const bad = [];
    for (const [f, y, n, p] of [['site/index.html', '確かめたこと', '確かめていないこと', '頁'], ['site/index.en.html', 'Checked', 'Not checked', 'Pages']]) {
      const h = String(x[f] || '');
      if (!h.includes('<div class="proof"><section class="proof-col proof-yes"><h3>' + y + '</h3><ul><li><b>') || !h.includes('</ul></section><section class="proof-col proof-no"><h3>' + n + '</h3><ul><li>')) bad.push(f + '：機械検証の範囲が二枚の札に組まれていない');
      if (!new RegExp('<h2 id="[^"]*">' + p + '</h2>\\n?<ul class="index-list"><li><a href="riron(?:\\.en)?\\.html">[^<]+</a><span>').test(h)) bad.push(f + '：頁の並びが目次に組まれていない');
    }
    return bad;
  });
  return res;
}

/* ---- 壊し方 ---- */
function breaks(x) {
  const rep = (f, a, b) => () => { const y = Object.assign({}, x); if (!y[f] || !y[f].includes(a)) throw new Error(`${f} に「${a.slice(0, 16)}」が無い`); y[f] = y[f].split(a).join(b); return y; };
  const add = (f, s) => () => Object.assign({}, x, { [f]: (x[f] || '') + s });
  const json = (f, fn) => () => { const y = Object.assign({}, x); const o = JSON.parse(y[f]); fn(o); y[f] = JSON.stringify(o, null, 2) + '\n'; return y; };
  const ptx = (f, fn) => () => { const y = Object.assign({}, x); y[PDFTEXT] = Object.assign({}, x[PDFTEXT], { [f]: fn(x[PDFTEXT][f] || '') }); return y; };
  const NUM = cc(50, 49, 55), TWO = cc(73, 81), KAN = cc(0x4e8c, 0x767e, 0x5341, 0x4e03);
  return [
    ['favicon.ico を手で差し替える', rep('site/favicon.ico', 'bin:', 'bin:a'), 'site/ が、src/'],
    ['site/ を手で直す', rep('site/terms.html', '<h2 ', '<h2 data-x="1" '), 'site/ が、src/'],
    ['頁から apple-touch-icon の印を外す', rep('site/riron.html', '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n', ''), '印の画素'],
    ['404 の頁の印を、根からでない道に戻す', rep('site/404.html', 'href="/apple-touch-icon.png"', 'href="apple-touch-icon.png"'), '印の画素'],
    ['頁から共有のカードを外す', rep('site/keiko.en.html', '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:card" content="summary">'), '印の画素'],
    ['はじめの頁の頭から暴力の断りを外す', rep('src/index.md', '天機剣理流は、暴力を推奨するものではありません。\n剣・斬り', '剣・斬り'), '暴力を推奨しない'],
    ['英語の下の欄の暴力の断りを崩す', rep('site/privacy.en.html', 'Tenki Kenri-ryū does not encourage violence.', 'Tenki Kenri-ryū encourages nothing.'), '暴力を推奨しない'],
    ['README から暴力の断りを外す', rep('README.md', '天機剣理流は、暴力を推奨するものではありません。', ''), '暴力を推奨しない'],
    ['暴力の断りの節を二番目に下げる', rep('src/index.md', '## 暴力を推奨しない', '## 前置き\n\n前置きです。\n\n## 暴力を推奨しない'), '暴力を推奨しない'],
    ['一つの頁の下の欄から ORCID の一文を外す', rep('site/kishido.html', '<p class="ident">', '<p class="x">'), '同姓同名'],
    ['ORCID の番号を一字変える', rep('site/faq.en.html', 'ORCID 0009-0000-1406-0547</a>', 'ORCID 0009-0000-1406-0548</a>'), '同姓同名'],
    ['名称と権利から同姓同名の一文を外す', rep('site/names.html', 'このサイトの根本卓哉は、ORCID 0009-0000-1406-0547 の根本卓哉です。同姓同名の別の方とは関係がありません。ORCID', 'ORCID'), '同姓同名'],
    ['README から同姓同名の一文を外す', rep('README.en.md', 'The Takuya Nemoto of this site is the holder of ORCID 0009-0000-1406-0547, and is unrelated to anyone else of the same name.', ''), '同姓同名'],
    ['はじめの頁から創作武術の一文を外す', rep('site/index.html', '天機剣理流は、根本卓哉が創った創作武術です。', ''), '創作武術の二文'],
    ['はじめの頁から位置づけのブランドの一文を外す', rep('site/index.html', '天機剣理流は、根本卓哉が自身の象徴として剣をかたどったブランドです。', ''), '位置づけ'],
    ['英語のはじめの頁から、空想の設定遊びではない旨を外す', rep('site/index.en.html', 'Nor is it a game of make-believe settings', 'It is a game'), '位置づけ'],
    ['英語の免責事項から系譜に属さない旨を外す', rep('site/legal.en.html', 'It is not a traditional school and belongs to the lineage of no school.', ''), '創作武術の二文'],
    ['作り話の断りを戻す', add('src/ryuha.md', '\nこの頁は設定です。\n'), '創作武術の二文'],
    ['英語で作り話と言う', add('src/keiko.en.md', '\nThis is fiction.\n'), '創作武術の二文'],
    ['身体の知を能力として言う', add('src/ryuha.md', '\n根本卓哉は身体の知を持つ。\n'), '身体の知'],
    ['運営者の能力を主張する', add('src/about.md', '\n運営者は、達人の能力を持つ。\n'), '身体の知'],
    ['英語で運営者の才を言う', add('src/about.en.md', '\nThe operator is gifted.\n'), '身体の知'],
    ['免責事項から団体と関係がない旨を外す', rep('site/legal.html', '天機剣理流は、既存のどの流派とも、どの団体とも関係がありません。', ''), '決まりの頁（legal）'],
    ['英語の免責事項から刃物の文を外す', rep('site/legal.en.html', 'No real blade is held, and no training with blades is recommended.', ''), '決まりの頁（legal）'],
    ['免責事項から比べない旨を外す', rep('site/legal.html', 'ほかの武術や、どの団体の段や称号とも、強さを比べません。', ''), '決まりの頁（legal）'],
    ['免責事項から守り手が位でない旨を外す', rep('site/legal.html', '守り手を託すことは、誰かの技を認めることでも、位を与えることでもありません。', ''), '決まりの頁（legal）'],
    ['英語の免責事項の守り手を、今いることにする', rep('site/legal.en.html', 'At present there is no keeper.', 'At present there is a keeper.'), '決まりの頁（legal）'],
    ['免責事項から団体でない旨を外す', rep('site/legal.html', '団体ではありません。構成員も会員も募りません。法人格はありません。', ''), '決まりの頁（legal）'],
    ['参加の規程から 18 歳以上の条件を外す', rep('site/sanka.html', '18 歳以上の人。', ''), '決まりの頁（sanka）'],
    ['英語の参加の規程から、言語モデルに渡さない旨を外す', rep('site/sanka.en.html', 'The operator gives posts to no language model, even with consent.', ''), '決まりの頁（sanka）'],
    ['参加の規程から、体を動かした報告を受けない旨を外す', rep('site/sanka.html', '体を動かして確かめた報告は、issue でも Discord でも受けません。', ''), '決まりの頁（sanka）'],
    ['名称と権利から称号でない旨を外す', rep('site/names.html', 'この名乗りは、法令が定める称号ではありません。', ''), '決まりの頁（names）'],
    ['英語の名称と権利から商標の文を外す', rep('site/names.en.html', 'The name Tenki Kenri-ryū is not registered as a trademark.', ''), '決まりの頁（names）'],
    ['適法性から弁護士の確認の文を外す', rep('site/legality.html', 'この読みは、弁護士の確認を受けていません。', ''), '決まりの頁（legality）'],
    ['求めと連絡で連絡先を作る', rep('site/requests.html', 'このほかの連絡先は作りません。', 'メールでも受けます。'), '決まりの頁（requests）'],
    ['安全から受身の文を外す', rep('site/legal.html', '受身は、日々の一人稽古に入れません。', ''), '安全の文'],
    ['英語の安全から当身の文を外す', rep('site/legal.en.html', 'Atemi is stopped short of the partner.', ''), '安全の文'],
    ['SNS の文を打ち消す', rep('site/legal.html', 'SNS だけは、緩く運用しています。', 'SNS も、厳密に運用しています。'), 'SNS'],
    ['はじめの頁の要点を一つ外す', rep('site/index.en.html', 'Training is empty-handed. No real blade is held, and no training with blades is recommended.', ''), 'はじめの頁が'],
    ['関連する著作を頭から下げる', rep('site/index.html', '<aside class="works"', '<div class="works"'), '関連する著作'],
    ['関連する著作の一つ目を入れ替える', rep('site/index.html', 'DOI 10.5281/zenodo.22765695</a>', 'DOI 10.5281/zenodo.22058254</a>'), '関連する著作'],
    ['対応の先の名を消す', rep('site/riron.html', ' id="adversarial"', ' id="x"'), '関連する著作'],
    ['英語の対応を一つ外す', rep('site/index.en.html', '<p class="work-corr">Corresponds to: <a href="ryuha.en.html#okite-2">Precept 2, <span lang="ja">独立自足</span></a>; <a href="riron.en.html#adversarial">The school\'s first question (the three things solo training leaves out)</a></p>', '<p class="work-corr">Corresponds to: Precept 2</p>'), '関連する著作'],
    ['記録に無い DOI を書く', add('src/kishido.md', '\n- 10.5281/zenodo.99999999\n'), 'DOI・SSRN・NDL'],
    ['記録に無い NDL の番号を書く', add('README.md', '\ninfo:ndljp/pid/99999999\n'), 'DOI・SSRN・NDL'],
    ['一覧から DOI を一つ外す', json('verification/dois.json', (o) => { delete o.ids['10.5281/zenodo.22765695']; }), 'DOI・SSRN・NDL'],
    ['掟の額を一つ外す', rep('site/index.html', '<li class="plaque"><span class="okite-no" lang="ja">五</span>', '<li class="x"><span class="okite-no" lang="ja">五</span>'), '流の掟'],
    ['流儀の掟の札を一つ崩す', rep('site/ryuha.en.html', '<div class="card okite-card">', '<div class="card">'), '流の掟'],
    ['退けた掟の言い回しを戻す', add('src/riron.md', '\n己の帝であれ。\n'), '流の掟'],
    ['英語で退けた掟を戻す', add('README.en.md', "\nDon't grip — cut.\n"), '流の掟'],
    ['一人型を一本足す（見出しだけ）', rep('site/keiko.html', '<h3 id="二本目-一足">', '<h3 id="x">足した型</h3>\n<h3 id="二本目-一足">'), '同じ欄の並び'],
    ['相対型から安全の欄を外す', rep('site/keiko.html', '<li>安全：受け手が前の受身を身につけるまでは', '<li>注意：受け手が前の受身を身につけるまでは'), '同じ欄の並び'],
    ['基本の要の数の文を崩す', rep('site/taijutsu.en.html', 'There are 9 fundamentals.', 'There are nine fundamentals.'), '同じ欄の並び'],
    ['日々の稽古に書くことを求める', rep('site/keiko.html', '<li>やること：自然体で立ち、', '<li>やること：帳面を手に、自然体で立ち、'), '同じ欄の並び'],
    ['騎士道の徳を一つ足す（見出しだけ）', rep('site/kishido.html', '<h3 id="礼">', '<h3 id="x">足した徳</h3>\n<h3 id="礼">'), '同じ欄の並び'],
    ['技域から上の段の欄を外す', rep('site/taijutsu.en.html', '<li>The higher layer: in application, one of the three families', '<li>Later: in application, one of the three families'), '四つの技域'],
    ['技域から図を外す', rep('site/taijutsu.html', 'aria-labelledby="fig-newaza"', 'aria-labelledby="fig-x"'), '四つの技域'],
    ['型の図を一つ外す', rep('site/keiko.en.html', 'aria-labelledby="fig-p3"', 'aria-labelledby="fig-x"'), '図：'],
    ['学び方の図を外す', rep('site/keiko.html', 'aria-labelledby="fig-manabi"', 'aria-labelledby="fig-y"'), '図：'],
    ['正中の図を二度置く', rep('site/taijutsu.html', '</main>', '<p aria-labelledby="fig-seichu"></p>\n</main>'), '図：'],
    ['騎士道から武士道と混ぜない旨を外す', rep('site/kishido.html', 'この剣理は、騎士の系譜も、騎士道との歴史のつながりも名乗らない。', ''), '騎士道の頁'],
    ['ユンガーの節から美しく描くことを退ける文を外す', rep('site/kishido.en.html', 'This art rejects every glorification of war and violence.', ''), '騎士道の頁'],
    ['ユンガーの節から政治の立場を取らない文を外す', rep('site/kishido.html', 'この剣理は、政治の立場を取らず、どの政治の運動も支持しない。', ''), '騎士道の頁'],
    ['典拠の一つの年を変える', rep('site/kishido.html', 'Maurice Keen, Chivalry, Yale University Press, New Haven and London, 1984.', 'Maurice Keen, Chivalry, Yale University Press, New Haven and London, 1985.'), '騎士道の頁'],
    ['騎士道の頁に DOI を書く', rep('site/kishido.en.html', '</main>', '<p>See doi.org.</p>\n</main>'), '騎士道の頁'],
    ['中身の頁で運営者と言う', rep('site/keiko.html', '根本卓哉が、公開した仕事の誤りを', '運営者が、公開した仕事の誤りを'), '中身の頁の本文'],
    ['英語の中身の頁で operator と言う', rep('site/kishido.en.html', 'Takuya Nemoto also runs', 'The operator also runs'), '中身の頁の本文'],
    ['段で強さを比べる', add('src/faq.md', '\nこの剣理の極は、七段を超える。\n'), '段や位で強さ'],
    ['英語で段と比べる', add('src/faq.en.md', '\nKiwami is above a seventh dan.\n'), '段や位で強さ'],
    ['数を書く', add('src/keiko.md', `\n値は ${NUM} です。\n`), '出してはならない'],
    ['英字の二字を記録に書く', add('CHANGELOG.md', `\n- ${TWO.toLowerCase()} の欄。\n`), '出してはならない'],
    ['全角の二字を書く', add('src/legal.md', `\n${cc(0xff29, 0xff31)}\n`), '出してはならない'],
    ['四字の語を書く', add('README.md', `\n${cc(0x77e5, 0x80fd, 0x6307, 0x6570)}\n`), '出してはならない'],
    ['漢数字の四字を書く', add('src/riron.md', `\n${KAN}\n`), '出してはならない'],
    ['師範を名乗る', add('src/index.md', '\n根本卓哉は師範です。\n'), '位と権威'],
    ['英語で段位を出す', add('src/terms.en.md', '\nA dan rank is given.\n'), '位と権威'],
    ['作品の流派の名を借りる', add('src/design.md', '\n飛天御剣流に似せます。\n'), '作品や実在'],
    ['柔道の技の名を借りる', add('src/taijutsu.md', '\n背負投に近い。\n'), '作品や実在'],
    ['天然理心流を名の調べの外で出す', add('src/ryuha.md', '\n天然理心流に学びます。\n'), '作品や実在'],
    ['理論の頁に最強を戻す', add('src/riron.md', '\n天機剣理流は、理論上最強格を名乗る。\n'), '最強の名乗り'],
    ['はじめの頁に予想を戻す', add('src/index.md', '\n機の窓は、黄金比の窓の予想と、その解決に拠る。\n'), '最強の名乗り'],
    ['英語で作用素を裏付けにする', add('src/riron.en.md', '\nThe Trinity operator is a contraction mapping.\n'), '最強の名乗り'],
    ['README でマルクスと比べる', add('README.md', '\n## 比べ\n\nマルクスと比べます。\n'), '最強の名乗り'],
    ['言葉の出所の文を外す', rep('site/riron.html', 'この剣理が作った言葉ではない。', ''), '最強の名乗り'],
    ['英語の保証しない文を外す', rep('site/riron.en.html', 'Tenki Kenri-ryū does not guarantee any result in fighting or in self-defence from training.', ''), '最強の名乗り'],
    ['政治の立場を取らない文を外す', rep('site/riron.html', 'この剣理は、政治の立場を取らず、どの政治の運動も支持しない。', ''), '政治の立場'],
    ['繋がりを断つ文を外す', rep('site/riron.en.html', 'The ties are cut, not claimed.', ''), '理論の頁が'],
    ['流儀の頁から「理を同じく」を外す', rep('site/ryuha.html', '理を同じくすることは、系譜を同じくすることではない。', ''), '理論の頁が'],
    ['隠した教えはない旨を外す', rep('site/riron.html', '隠した教えはない。', ''), '隠した教え'],
    ['英語の「すべて記す」を外す', rep('site/riron.en.html', 'What this art sets down is all of it.', ''), '隠した教え'],
    ['型に握力を要する', add('src/keiko.md', '\n型には握力が要る。\n'), '体の力に頼る'],
    ['英語で握りを求める', add('src/keiko.en.md', '\nA firm grip is needed.\n'), '体の力に頼る'],
    ['秘伝を置く', add('src/ryuha.md', '\n秘伝は口伝で伝える。\n'), '神秘の語'],
    ['英語で神秘を言う', add('src/riron.en.md', '\nThe mystic energy flows.\n'), '神秘の語'],
    ['天の読みを外す', rep('site/ryuha.en.html', "Heaven here means the conditions outside one's control, not heaven or a god as a power.", ''), '神秘の語'],
    ['忍者の語を置く', add('src/keiko.md', '\n手裏剣を思い描く。\n'), '忍者らしさ'],
    ['英語で身を隠す', add('src/riron.en.md', '\nHide in the shadow.\n'), '忍者らしさ'],
    ['暗殺の術を置く', add('src/taijutsu.md', '\n待ち伏せの読みである。\n'), '忍者らしさ'],
    ['英語で襲う', add('src/index.en.md', '\nThis is how to attack.\n'), '忍者らしさ'],
    ['必殺の名を置く', add('README.md', '\n必殺の一手です。\n'), '忍者らしさ'],
    ['太刀を理念の一文の外で使う', add('src/riron.md', '\n太刀を振る。\n'), '忍者らしさ'],
    ['開祖を名乗る', add('src/index.md', '\n根本卓哉は開祖です。\n'), '開祖などの呼び方'],
    ['英語で founder と呼ぶ', add('src/ryuha.en.md', '\nThe founder speaks.\n'), '開祖などの呼び方'],
    ['理主を名乗りの外で使う', add('CHANGELOG.md', '\n- 理主が決めました。\n'), '開祖などの呼び方'],
    ['呼び方の一文を外す', rep('site/ryuha.en.html', 'Tenki Kenshi (<span lang="ja">天機剣士</span>) is the name of one who practises the reason of the sword of Tenki Kenri-ryū; it is neither a rank nor a lineage title, and hands nothing on.', ''), '開祖などの呼び方'],
    ['天機剣士を名乗りの外で使う', add('README.md', '\n天機剣士が決めました。\n'), '開祖などの呼び方'],
    ['前の呼び方を頁に戻す', rep('site/names.html', '天機剣士は、天機剣理流の剣の理を稽古する者の呼び名で', '理主は、天機剣理流の剣の理を稽古する者の呼び名で'), '開祖などの呼び方'],
    ['象徴を一つ足す（見出しだけ）', rep('site/ryuha.html', '<h3 id="剣">', '<h3 id="x">足した象徴</h3>\n<h3 id="剣">'), '散文の数'],
    ['稽古の段を一つ足す', rep('site/keiko.en.html', '<li>Fundamentals:', '<li>Extra.</li><li>Fundamentals:'), '散文の数'],
    ['五つの定めに一つ足す', rep('site/riron.html', '<li>己の限りを書いていること。</li>', '<li>己の限りを書いていること。</li><li>足した定め。</li>'), '散文の数'],
    ['変更の記録の頁の数を崩す', rep('CHANGELOG.md', '頁は日英それぞれ 24 です。', '頁は日英それぞれ 23 です。'), '散文の数'],
    ['英語の頁の見出しを一つ足す', rep('site/terms.en.html', '<h2 id="law">', '<h2 id="z">Extra</h2>\n<h2 id="law">'), '見出しの数'],
    ['適法性の句を作り出す', json('verification/legal-matrix.json', (o) => { o.laws[1].quotes[0].text = '学位その他の称号'; }), '適法性の表'],
    ['適法性の保つ文を作り出す', json('verification/legal-matrix.json', (o) => { o.laws[0].by[0].ja = '稽古は木刀で行います。'; }), '適法性の表'],
    ['適法性の無いものを要件の外にする', json('verification/legal-matrix.json', (o) => { o.laws[2].denied = 5; }), '適法性の表'],
    ['写しの無い法令に句を作る', json('verification/legal-matrix.json', (o) => { o.laws[6].quotes.push({ key: '医師法 第18条', text: '医師でなければ' }); }), '適法性の表'],
    ['写しから刀剣の法を外す', rep('verification/statutes-texts.json', '"銃砲刀剣類所持等取締法 第22条": {', '"銃砲刀剣類所持等取締法 第23条": {'), '適法性の表'],
    ['免責事項に条文の句を戻す', rep('site/legal.html', '</main>', '<p>軽犯罪法第1条第2号は、「正当な理由がなくて刃物」と定めます。</p>\n</main>'), '適法性の表'],
    ['点検の記録に句を作り出す', rep('docs/legal-audit-2026-12-01.md', '「正当な理由がなくて刃物」', '「正当な理由なく刃物」'), '法令の点検の記録'],
    ['点検の記録の表の行を一つ外す', rep('docs/legal-audit-2026-12-01.md', '| 同姓同名の取り違え |', '同姓同名の取り違え |'), '法令の点検の記録'],
    ['損害の免除を全部にする', rep('site/terms.html', 'このサイトを使ったことで生じた損害について、運営者は責任を負いません。', 'このサイトを使ったことで生じた一切の損害について、運営者は一切の責任を負いません。'), '損害について'],
    ['英語で損害の但し書きを消す', rep('site/terms.en.html', 'This does not apply where the law does not allow such an exclusion, including where the operator acted intentionally or with gross negligence.', ''), '損害について'],
    ['典拠の札を作り出す', add('src/ryuha.md', '\n- 作り出した典拠（`tkr-made`）。\n'), '典拠の札'],
    ['名乗りをほかの頁に書く', add('src/privacy.md', '\n天機剣士 根本卓哉が扱います。\n'), '名乗りが'],
    ['下の欄から開示を外す', rep('site/design.html', 'Claude は著者ではありません。', ''), '開示'],
    ['外の画像を読む', rep('site/index.html', '</main>', '<img src="https://example.com/a.png" alt="">\n</main>'), '外へ何も要求'],
    ['スクリプトを置く', rep('site/ryuha.html', '</body>', '<script src="x.js"></script>\n</body>'), '外へ何も要求'],
    ['構造化の資料をほかの頁にも置く', rep('site/faq.html', '</head>', '<script type="application/ld+json">{}</script>\n</head>'), '外へ何も要求'],
    ['構造化の資料から ORCID を外す', rep('site/index.html', '"sameAs": [\n        "https://orcid.org/0009-0000-1406-0547"\n      ]', '"sameAs": []'), '外へ何も要求'],
    ['CSS で外の書体を読む', add('assets/style.css', '\n@font-face { font-family: x; src: url(https://example.com/x.woff2); }\n'), '外へ何も要求'],
    ['暗い表示の文字を沈める', rep('assets/style.css', '--muted: #b8b3aa;', '--muted: #3a3a3a;'), '色の組'],
    ['墨の版の字を沈める', rep('assets/style.css', '--plate-muted: #b9b4aa;', '--plate-muted: #4a4a4a;'), '色の組'],
    ['正本の写しを一字変える', add('SECURITY.md', ' '), '正本の写し'],
    ['窓を 0.6 から始める', rep('site/index.html', '<rect class="window" x="', '<rect class="window" x="1'), '頭の絵'],
    ['変更の知らせから一日を外す', rep('site/feed.xml', '<entry>', '<x>'), '変更の知らせ'],
    ['頁から変更の知らせを外す', rep('site/names.en.html', 'type="application/atom+xml"', 'type="text/plain"'), '変更の知らせ'],
    ['lastmod の控えをずらす', json('data/lastmod.json', (o) => { o.pages['index.html'].date = '2026-11-30'; }), 'lastmod の控え'],
    ['頁を直して控えを改めない', rep('site/terms.html', '<h1>', '<h1 class="x">'), 'lastmod の控え'],
    ['鍵のファイルの中身を変える', rep('site/' + INDEXNOW_KEY + '.txt', INDEXNOW_KEY, 'x'), 'IndexNow の鍵'],
    ['一つの頁から Search Console の一つ目の meta を外す', rep('site/terms.html', '<meta name="google-site-verification" content="' + GSC[0] + '">\n', ''), 'IndexNow の鍵'],
    ['一つの頁から Search Console の二つ目の meta を外す', rep('site/keiko.en.html', '<meta name="google-site-verification" content="' + GSC[GSC.length - 1] + '">\n', ''), 'IndexNow の鍵'],
    ['一つの頁の Search Console の meta を二重にする', rep('site/index.html', '<meta name="google-site-verification" content="' + GSC[0] + '">\n', '<meta name="google-site-verification" content="' + GSC[0] + '">\n<meta name="google-site-verification" content="' + GSC[0] + '">\n'), 'IndexNow の鍵'],
    ['頁を地図から外す', rep('site/sitemap.xml', '<loc>https://tenki-kenri-ryu.vercel.app/design.html</loc>', ''), 'サイトの地図'],
    /* 型の譜・段の目安・あゆみ・ファンクラブの案・表（2026-12-15） */
    ['型の譜の型の名を、稽古の頁と変える', rep('site/kata.html', '<h3 id="二本目-一足">二本目　一足</h3>', '<h3 id="二本目-一足">二本目　一歩</h3>'), '型の譜が'],
    ['型の譜で、体系の頁に無い言明を指す', rep('site/kata.en.html', 'System: D6, D7, T3.', 'System: D6, D7, T9.'), '型の譜が'],
    ['型の譜の掟を取り違える', rep('site/kata.html', '掟：三、機前先測。一歩で', '掟：三、正中不譲。一歩で'), '型の譜が'],
    ['型の譜に、基本の要に無い名を書く', rep('site/kata.html', '要：立ち・構え・残心。', '要：立ち・構え・跳躍。'), '型の譜が'],
    ['英語の型の譜で、要の名を崩す', rep('site/kata.en.html', 'Fundamentals: posture, footwork, distance, the remaining mind.', 'Fundamentals: posture, footwork, range, the remaining mind.'), '型の譜が'],
    ['型の譜の拍を一つ飛ばす', rep('site/kata.html', '（三）手刀を額の前まで静かに上げる。', '（四）手刀を額の前まで静かに上げる。'), '型の譜が'],
    ['型の譜に型を一本足す（見出しだけ）', rep('site/kata.html', '<h3 id="三本目-開き">', '<h3 id="x">足した型</h3>\n<h3 id="三本目-開き">'), '同じ欄の並び'],
    ['段の目安の段の名を変える', rep('site/dan.en.html', '>Application</h3>', '>Applying</h3>'), '段の目安の段の名'],
    ['段の目安の欄を崩す', rep('site/dan.html', 'よくある崩れ：', 'よくある誤り：'), '同じ欄の並び'],
    ['年表に、変更の記録に無い日を書く', rep('site/ayumi.html', '<time datetime="2026-12-08">2026-12-08</time>', '<time datetime="2026-12-09">2026-12-09</time>'), 'あゆみの年表'],
    ['変更の記録から一日の節を外す', rep('CHANGELOG.md', '## 2026-12-07\n', ''), 'あゆみの年表'],
    ['あゆみの図の点を一つ外す', rep('site/ayumi.en.html', '<circle class="fig-node" cx="50"', '<circle class="fig-x" cx="50"'), 'あゆみの年表'],
    ['案の頁で、募っていることにする', rep('site/fanclub.html', 'いまは会員を募っていません。', 'いまは会員を募っています。'), 'ファンクラブの案'],
    ['案の頁に申し込みの様式を置く', rep('site/fanclub.en.html', '</main>', '<form><input name="email"></form>\n</main>'), 'ファンクラブの案'],
    ['案の頁の頭に別の節を置く', rep('site/fanclub.html', '<section aria-labelledby="いまの状態">', '<section aria-labelledby="z"><h2 id="z">前置き</h2></section>\n<section aria-labelledby="いまの状態">'), 'ファンクラブの案'],
    ['英語のはじめの頁から、募らない旨を外す', rep('site/index.en.html', 'No members are sought now.', 'Members are welcome now.'), 'ファンクラブの案'],
    ['個人情報の取り扱いから、案を指す文を外す', rep('site/privacy.html', 'この案のために集めている情報はありません。', ''), 'ファンクラブの案'],
    ['一つの頁の下の欄から、案へのつなぎを外す', rep('site/riron.html', '<li><a href="fanclub.html">', '<li><a href="x.html">'), 'ファンクラブの案'],
    ['案の年齢を、参加の規程と変える', rep('site/fanclub.html', '18 歳以上の人とする案です。', '16 歳以上の人とする案です。'), 'ファンクラブの案'],
    ['表を記号のまま出す', rep('site/index.html', '<div class="table-wrap" role="region"', '<p>| 基準 |</p><div class="table-wrap" role="region"'), '表が表として'],
    ['表の題を外す', rep('site/index.en.html', '<caption id="where-this-stands-table">Where this stands</caption>', ''), '表が表として'],
    ['表の囲みをキーボードで着けなくする', rep('site/index.html', 'role="region" tabindex="0"', 'role="region"'), '表が表として'],
    ['英語の頁の日本語から lang を外す', rep('site/kata.en.html', '<span lang="ja">独立自足</span>', '独立自足'), '英語の頁の本文に出る日本語'],
    ['段の目安から、稽古の頁に無い名を指す', rep('site/dan.html', 'href="keiko.html#daily"', 'href="keiko.html#mainichi"'), '頁と頁をつなぐ道'],
    ['無い頁を指す', rep('site/about.en.html', 'href="kata.en.html"', 'href="kata2.en.html"'), '頁と頁をつなぐ道'],
    ['意匠の頁で、印の帯を頭の絵の窓と同じに書く', rep('site/design.html', '帯は S/φ − 4 から 2S/3 + 4 までです。', '帯は 1/φ から 2/3 までです。'), '印の窓の帯'],
    ['印の帯を細くする', rep('site/assets/mark.svg', 'height="48" fill="#3b4b5c"', 'height="48" fill="#3b4b5d"'), '印の窓の帯'],
    ['英語の位置づけの表の行の見出しを崩す', rep('site/index.en.html', '<th scope="row">Strength</th>', '<td>Strength</td>'), '表が表として'],
    ['あゆみの図を外す', rep('site/ayumi.en.html', 'aria-labelledby="fig-ayumi"', 'aria-labelledby="fig-z"'), '図：'],
    ['支持基底の図を外す', rep('site/taikei.html', 'aria-labelledby="fig-shiji"', 'aria-labelledby="fig-z"'), '図：'],
    ['名の最初の記録を、solitary-school の CLAUDE.md に戻す', rep('site/ryuha.html', 'b64d37c', '68c86e6'), '名が最初に記録に出た所'],
    ['英語のあゆみの年表から、最初の記録のコミットを外す', rep('site/ayumi.en.html', '(commit b64d37c, 17:01 Japan time)', ''), '名が最初に記録に出た所'],
    ['名称と権利から、翌日の記録を外す', rep('site/names.html', '（コミット 68c86e6）', ''), '名が最初に記録に出た所'],
    /* 本の形の PDF（2026-12-15） */
    ['本の PDF を手で差し替える', rep('site/book/tenki-kenri-ryu.pdf', 'bin:', 'bin:a'), '本の形の PDF'],
    ['英語の本の PDF を、組んだものと違えて置く', rep('book/tenki-kenri-ryu.en.pdf', 'bin:', 'bin:b'), '本の形の PDF'],
    ['控えの本の中身を古くする', json('book/book.json', (o) => { o.editions.ja.source_sha256 = '0'.repeat(64); }), '本の形の PDF'],
    /* 2026-12-15 の main（c7e3310）。本の入力がまだ無かったコミットで、CI は履歴をすべて取り寄せる。 */
    ['控えのもとのコミットを、入力の違う古いコミットにする', json('book/book.json', (o) => { o.commit = 'c7e3310564603768da9751a2f24b7486183746fc'; }), '本の形の PDF'],
        ['控えのもとのコミットを短くする', json('book/book.json', (o) => { o.commit = o.commit.slice(0, 7); }), '本の形の PDF'],
    ['このサイトについての頁から本へのつなぎを外す', rep('site/about.html', 'href="book/tenki-kenri-ryu.pdf"', 'href="book/x.pdf"'), '本の形の PDF'],
    ['このサイトについての頁の本の日を変える', rep('site/about.en.html', `Edition ${BOOKJS.BOOK.edition}, ${BOOKJS.BOOK.date}, PDF`, `Edition ${BOOKJS.BOOK.edition}, 2000-01-01, PDF`), '本の形の PDF'],
    ['本の字に名乗りの呼び方を入れる', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s + '\n' + cc(0x7406, 0x4e3b) + '\n'), '本の形の PDF'],
    ['英語の本の字から暴力の断りを外す', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => s.split('does not encourage').join('does encourage')), '本の形の PDF'],
    ['本の奥付から発行者を外す', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s.split('発行者').join('')), '本の形の PDF'],
    ['本の奥付と表紙から、もとのコミットを外す', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => s.replace(/[0-9a-f]{40}/g, 'abc')), '本の形の PDF'],
    ['本の安全の文を一つ外す', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s.replace(new RegExp([...'受身は、日々の一人稽古に入れません。'].join('\\s*'), 'g'), '')), '本の形の PDF'],
    ['本の奥付に DOI を書く', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s.replace(/\f?$/, '\nDOI 10.5281/zenodo.1\n\f')), '本の形の PDF'],
    ['目次に仮の頁の番号を残す', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => { const p = s.split('\f'); p[2] += '\n000\n'; return p.join('\f'); }), '本の形の PDF'],
        ['本の奥付に所属を書く', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => s.replace(/\f?$/, '\nExample University\n\f')), '本の形の PDF'],
    ['本の字に、相対型の拍を一つ戻す', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s + '\n' + (/^- 拍：(.+)$/m.exec(x['src/kata.md'].split('## 相対型の譜')[1]) || ['', ''])[1] + '\n'), '本の形の PDF'],
    ['英語の本の字に、相対型の運びを一つ戻す', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => s + '\n' + (/^- Course: (.+)$/m.exec(x['src/keiko.en.md'].split('## Paired forms\n')[1]) || ['', ''])[1] + '\n'), '本の形の PDF'],
    ['本の字から、相対型の安全の欄を一つ外す', ptx('site/book/tenki-kenri-ryu.en.pdf', (s) => s.replace(/the\s+hand-blade\s+stops\s+where\s+it\s+does\s+not\s+touch/g, '')), '本の形の PDF'],
    ['本の字から、相対型を外した旨の注を外す', ptx('site/book/tenki-kenri-ryu.pdf', (s) => s.replace(new RegExp([...'この本には、相対型の運び'].join('\\s*'), 'g'), '')), '本の形の PDF'],
    ['本の字が読めない', ptx('site/book/tenki-kenri-ryu.pdf', () => null), '本の形の PDF'],
    ['本の PDF を保存させる見出しを外す', json('site/vercel.json', (o) => { o.headers = o.headers.slice(0, 1); }), '本の形の PDF'],
    ['はじめにから、確かめていないことの一つを外す', rep('src/index.md', '- 理論と体系の頁の命題。Lean に写したのは、年表と条件だけ\n', ''), '機械検証の範囲が'],
    ['README から、確かめていないことの一つを外す', rep('README.en.md', '- That the records behind the chronology are authentic. The git history is a premise of the check, not its object\n', ''), '機械検証の範囲が'],
    ['確かめたことに、史料が本物であることを足す', rep('src/index.md', '確かめたこと：\n\n', '確かめたこと：\n\n- 年表のもとになった記録が本物であること\n'), '機械検証の範囲が'],
    ['英語の頁で、武術として効くことを確かめたことにする', rep('src/index.en.md', 'Sums only\n', 'Sums only\n- That the techniques work as a martial art\n'), '機械検証の範囲が'],
    ['Lean の表に一行足して、並びの数とずらす', rep('lean/TenkiKenriRyu/Chronology.lean', '  ⟨12, 15, hms 8 53 25, .tenki, "82917cf", some 37⟩', '  ⟨12, 15, hms 8 53 25, .tenki, "82917cf", some 37⟩,\n  ⟨12, 16, hms 8 0 0, .tenki, "0000000", some 1⟩'), '機械検証の範囲が'],
    ['日の差の定理の数を変える', rep('lean/TenkiKenriRyu/Chronology.lean', 'dayOfYear 9 15 = 77', 'dayOfYear 9 15 = 78'), '機械検証の範囲が'],
    ['節の頭の、断りの条件へのつなぎを外す', rep('src/index.md', '頭と上の断りに書いた条件を、稿の年表とともに Lean 4 で書き、機械で確かめています。\n', ''), '機械検証の範囲が'],
    ['はじめにの頁から、機械検証の範囲の節を外す', rep('site/index.en.html', 'The range of the machine check</h2>', 'Range</h2>'), '機械検証の範囲が'],
    ['英語の保存の節の main を一字変える', rep('README.en.md', 'swh:1:rev:1b7846adbcaef792b5b3d288dbf8315a4852df05', 'swh:1:rev:1b7846adbcaef792b5b3d288dbf8315a4852df06'), 'README の保存の節'],
    ['日英の保存の節の main を、履歴に無いものにそろえる', () => { const y = Object.assign({}, x); for (const f of ['README.md', 'README.en.md']) y[f] = y[f].split('1b7846adbcaef792b5b3d288dbf8315a4852df05').join('0000000000000000000000000000000000000000'); return y; }, 'README の保存の節'],
    ['機械検証の範囲を、二枚の札から外す', rep('site/index.html', '<div class="proof"><section class="proof-col proof-yes">', '<div><section class="proof-col proof-yes">'), 'はじめにの頁で、機械検証の範囲が'],
    ['英語の頁の並びを、目次から外す', rep('site/index.en.html', '<ul class="index-list">', '<ul>'), 'はじめにの頁で、機械検証の範囲が'],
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
    const terms = JSON.parse(raw.toString('utf8'))['規約'] || {};
    for (const k of s.terms_keys || []) if (JSON.stringify(terms[k]) !== JSON.stringify(st.terms[k])) bad.push(`規約の写し：${k} が記録と合わない`);
  }
  /* 関連する著作の番号は、運営者の記録（cpsbvbng26-dotcom の docs/doi-index.md）にあるものだけ。 */
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'dois.json'), 'utf8'));
  const r2 = await fetch(`https://raw.githubusercontent.com/${d.source.repository}/${d.source.commit}/${d.source.file}`);
  if (!r2.ok) bad.push('番号の記録：読めない');
  else { const t2 = await r2.text(); for (const id of Object.keys(d.ids)) if (!t2.includes(id)) bad.push(`番号の記録に無い：${id}`); }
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
