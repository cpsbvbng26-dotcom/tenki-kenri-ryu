#!/usr/bin/env node
/* Lean の形式化（lean/）の検査（2026-12-23）。
 *
 *   node verification/check_lean.js                 # 数・禁止の語・取り込み・README の数と名、年表の行と git の履歴
 *   node verification/check_lean.js --audit-src     # 公理監査の Lean の文（#print axioms を全定理に一つずつ）を標準出力へ書く
 *   node verification/check_lean.js --axioms <file> # その文を lake env lean で走らせた出力を読み、公理と README の数を突き合わせる
 *   node verification/check_lean.js --break         # 写しを壊し、どの壊し方でも落ちることを確かめる
 *
 * 年表（lean/TenkiKenriRyu/Chronology.lean の table）は、稿（10.5281/zenodo.25253067）の表 2 の写しである。
 * Lean は、表の日付と時刻の形と並びを確かめる。表が git の履歴と合うことは、ここで確かめる：
 *   tenki-kenri-ryu の行は、稿の 2.1 節の main のコミット SNAPSHOT までの履歴で、その日（日本時間）のコミットの数が件数と同じで、
 *   その日の最も早い時刻のコミット（同じ秒に複数あれば、その中で他のすべての祖先であるもの）の短い名と時刻が行と同じこと。
 *   ほかのリポジトリの 2 行は、兄弟の複製（../cpsbvbng26-dotcom、../solitary-school）があるときだけ、コミットの時刻を確かめる。
 * 定理の数と公理の組ごとの数は、README（日英）に書いた数と突き合わせる（決めごと 5）。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const LEAN = 'lean';
const MODULES = ['TenkiKenriRyu/Chronology.lean', 'TenkiKenriRyu/Conditions.lean'];
const TOOLCHAIN = 'leanprover/lean4:v4.15.0';
const ALLOWED_AXIOMS = ['propext', 'Quot.sound', 'Classical.choice'];
const SNAPSHOT = 'efc95fccd83213b95d2611dd0c36a40072c7b4f0';
const SIBLING = { profile: 'cpsbvbng26-dotcom', solitarySchool: 'solitary-school' };
const ESCAPES = [/\bsorry\b/, /\badmit\b/, /^\s*(private\s+|noncomputable\s+)*axiom\s/m, /\bnative_decide\b/, /@\[\s*(implemented_by|extern)\b/, /^\s*unsafe\s/m, /\bdebug\.skipKernelTC\b/, /\bofReduceBool\b/];
const TIES = ['LeanAllPapers', 'lean-all-papers', 'workspace', 'research notes', '/home/', '/Users/', '~/', 'C:\\'];

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function load() {
  const x = { lean: {} };
  for (const m of MODULES) x.lean[m] = read(path.join(LEAN, m));
  for (const f of ['TenkiKenriRyu.lean', 'lakefile.lean', 'lean-toolchain', 'lake-manifest.json']) x.lean[f] = read(path.join(LEAN, f));
  x.readme = read('README.md');
  x.readmeEn = read('README.en.md');
  x.workflow = read('.github/workflows/lean.yml');
  return x;
}

function theorems(src) {
  const out = [];
  const ns = [];
  for (const l of src.split('\n')) {
    let m;
    if ((m = l.match(/^\s*namespace\s+(\S+)/))) ns.push(m[1]);
    else if ((m = l.match(/^\s*end\s+(\S+)\s*$/)) && ns.length && ns[ns.length - 1] === m[1]) ns.pop();
    else if ((m = l.match(/^\s*(?:@\[[^\]]*\]\s*)?(?:private\s+|protected\s+)?(?:theorem|lemma)\s+(\S+)/))) out.push([...ns, m[1]].join('.'));
  }
  return out;
}

function counts(x) {
  const all = [];
  const per = {};
  for (const m of MODULES) { const t = theorems(x.lean[m]); all.push(...t); per[m] = t.length; }
  return { all, total: all.length, chronology: per[MODULES[0]], conditions: per[MODULES[1]] };
}

/* 年表の行を Lean の文から読む。 */
function rows(src) {
  const re = /⟨(\d+), (\d+), hms (\d+) (\d+) (\d+), \.(\w+), "([0-9a-f]{7})", (none|some (\d+))⟩/g;
  return [...src.matchAll(re)].map((m) => ({ month: +m[1], day: +m[2], time: [+m[3], +m[4], +m[5]], repo: m[6], commit: m[7], count: m[9] === undefined ? null : +m[9] }));
}
const pad = (n) => String(n).padStart(2, '0');
const dateOf = (r) => '2026-' + pad(r.month) + '-' + pad(r.day);
const timeOf = (r) => r.time.map(pad).join(':');

function git(dir, args) { return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: { ...process.env, TZ: 'Asia/Tokyo' }, stdio: ['ignore', 'pipe', 'ignore'] }); }

function readmeLines(c) {
  return {
    ja: ['| 定理 | ' + c.total + '（年表 ' + c.chronology + '、条件の模型 ' + c.conditions + '） |'],
    en: ['| Theorems | ' + c.total + ' (' + c.chronology + ' on the chronology, ' + c.conditions + ' on the model of the conditions) |'],
  };
}
function axiomLines(a) {
  return {
    ja: ['公理を一つも使わないもの ' + a.none + '、propext だけ ' + a.p + '、propext と Quot.sound ' + a.pq + '、三つすべて ' + a.pqc + ' です。'],
    en: [a.none + ' use no axiom, ' + a.p + ' use propext only, ' + a.pq + ' use propext and Quot.sound, and ' + a.pqc + ' use all three.'],
  };
}

function staticVerdict(x) {
  const bad = [];
  const c = counts(x);
  if (new Set(c.all).size !== c.all.length) bad.push('定理の名が重なっている');
  if (!(c.chronology > 0 && c.conditions > 0)) bad.push('二つの組のどれかに定理が無い');
  for (const [f, s] of Object.entries(x.lean)) {
    for (const r of ESCAPES) if (r.test(s)) bad.push(f + '：証明を飛ばす手立てか公理の宣言 ' + r);
    for (const w of TIES) if (s.includes(w)) bad.push(f + '：置かない語 ' + w);
  }
  for (const m of MODULES) {
    for (const l of x.lean[m].split('\n')) { const i = l.match(/^\s*import\s+(\S+)/); if (i && !/^TenkiKenriRyu\.[A-Z]\w*$/.test(i[1])) bad.push(m + '：外からの取り込み ' + i[1]); }
    if (!x.lean[m].includes('SPDX-License-Identifier: MIT')) bad.push(m + '：MIT の印');
    if (!x.lean[m].includes('Claude is not')) bad.push(m + '：言語モデル利用の開示');
  }
  const root = MODULES.map((m) => 'import ' + m.replace(/\.lean$/, '').replace(/\//g, '.')).join('\n') + '\n';
  if (x.lean['TenkiKenriRyu.lean'] !== root) bad.push('TenkiKenriRyu.lean：二つの組をすべて取り込む');
  if (x.lean['lean-toolchain'].trim() !== TOOLCHAIN) bad.push('lean-toolchain：' + TOOLCHAIN);
  let man = null;
  try { man = JSON.parse(x.lean['lake-manifest.json']); } catch (e) { bad.push('lake-manifest.json が読めない'); }
  if (man && (!Array.isArray(man.packages) || man.packages.length !== 0)) bad.push('lake-manifest.json：依存を持たない');
  if (/\brequire\b/.test(x.lean['lakefile.lean'])) bad.push('lakefile.lean：依存を持たない');
  if (!x.workflow.includes('lean-4.15.0-linux.tar.zst') || !/sha256sum -c/.test(x.workflow)) bad.push('lean.yml：Lean 4.15.0 を指紋つきで取る');
  if (!/fetch-depth: 0/.test(x.workflow)) bad.push('lean.yml：年表を履歴と比べるため、履歴をすべて取り寄せる');
  for (const cmd of ['node verification/check_lean.js', 'node verification/check_lean.js --audit-src', 'node verification/check_lean.js --axioms', 'node verification/check_lean.js --break', 'lake build']) if (!x.workflow.includes(cmd)) bad.push('lean.yml：' + cmd);
  const R = rows(x.lean[MODULES[0]]);
  if (R.length !== 10) bad.push('年表の行が 10 でない（' + R.length + '）');
  const L = readmeLines(c);
  for (const w of L.ja) if (!x.readme.includes(w)) bad.push('README.md：' + w);
  for (const w of L.en) if (!x.readmeEn.includes(w)) bad.push('README.en.md：' + w);
  for (const [f, s] of [['README.md', x.readme], ['README.en.md', x.readmeEn]]) {
    const named = [...s.matchAll(/`(TenkiKenriRyu\.[\w.']+)`/g)].map((m) => m[1]);
    if (named.length < 6) bad.push(f + '：稿と Lean の名の対応表');
    for (const n of named) if (!c.all.includes(n)) bad.push(f + '：在らない Lean の名 ' + n);
  }
  return { bad, c, R };
}

/* 年表の行と git の履歴。gitFn は、壊して確かめるときに作り物の履歴を渡せるようにしてある。 */
function historyVerdict(R, gitFn) {
  const bad = [];
  const notes = [];
  let log;
  try { log = gitFn(ROOT, ['log', SNAPSHOT, '--format=%H %cd', '--date=format-local:%Y-%m-%d %H:%M:%S']); } catch (e) { return { bad: ['稿のコミット ' + SNAPSHOT.slice(0, 7) + ' が履歴に無い（浅い複製か）'], notes }; }
  const commits = log.trim().split('\n').map((l) => { const [h, d, t] = l.split(' '); return { h, d, t }; });
  for (const r of R) {
    if (r.repo === 'tenki') {
      const day = commits.filter((k) => k.d === dateOf(r));
      if (r.count !== day.length) bad.push(dateOf(r) + '：件数 ' + r.count + ' と履歴 ' + day.length);
      if (!day.length) continue;
      const first = day.map((k) => k.t).sort()[0];
      const tied = day.filter((k) => k.t === first);
      let pick = tied[0];
      if (tied.length > 1) {
        const anc = tied.filter((a) => tied.every((b) => a === b || (() => { try { gitFn(ROOT, ['merge-base', '--is-ancestor', a.h, b.h]); return true; } catch (e) { return false; } })()));
        if (anc.length !== 1) { bad.push(dateOf(r) + '：同じ秒の ' + tied.length + ' 件の中に、他のすべての祖先が一つに決まらない'); continue; }
        pick = anc[0];
      }
      if (!pick.h.startsWith(r.commit)) bad.push(dateOf(r) + '：最初のコミット ' + r.commit + ' と履歴 ' + pick.h.slice(0, 7));
      if (first !== timeOf(r)) bad.push(dateOf(r) + '：時刻 ' + timeOf(r) + ' と履歴 ' + first);
    } else if (r.count !== null) bad.push(dateOf(r) + '：ほかのリポジトリの行に件数がある');
    else {
      const dir = path.join(ROOT, '..', SIBLING[r.repo] || '?');
      if (!fs.existsSync(path.join(dir, '.git'))) { notes.push(dateOf(r) + ' の行（' + (SIBLING[r.repo] || r.repo) + '）は、兄弟の複製が無いので確かめなかった'); continue; }
      let out = '';
      try { out = gitFn(dir, ['log', '-1', '--format=%H %cd', '--date=format-local:%Y-%m-%d %H:%M:%S', r.commit]).trim(); } catch (e) { bad.push(dateOf(r) + '：' + SIBLING[r.repo] + ' にコミット ' + r.commit + ' が無い'); continue; }
      const [, d, t] = out.split(' ');
      if (d !== dateOf(r) || t !== timeOf(r)) bad.push(dateOf(r) + '：' + SIBLING[r.repo] + ' の ' + r.commit + ' は ' + d + ' ' + t);
    }
  }
  return { bad, notes };
}

function auditSource(c) {
  return '-- 公理監査。node verification/check_lean.js --audit-src が書く。手で直さない。\nimport TenkiKenriRyu\n' + c.all.map((t) => '#print axioms ' + t).join('\n') + '\n';
}

function axiomVerdict(x, out) {
  const bad = [];
  const c = counts(x);
  const seen = new Map();
  for (const l of out.split('\n')) {
    let m;
    if ((m = l.match(/^'([^']+)' does not depend on any axioms\s*$/))) seen.set(m[1], seen.has(m[1]) ? ['twice'] : []);
    else if ((m = l.match(/^'([^']+)' depends on axioms: \[([^\]]*)\]\s*$/))) seen.set(m[1], (seen.has(m[1]) ? ['twice'] : []).concat(m[2].split(',').map((s) => s.trim()).filter(Boolean)));
    else if (/error|warning|sorry/i.test(l)) bad.push('監査の出力：' + l.slice(0, 80));
  }
  const a = { none: 0, p: 0, pq: 0, pqc: 0 };
  for (const t of c.all) {
    if (!seen.has(t)) { bad.push('監査に無い定理 ' + t); continue; }
    const ax = seen.get(t);
    if (ax.includes('twice')) bad.push('監査に二度ある定理 ' + t);
    for (const k of ax) if (k !== 'twice' && !ALLOWED_AXIOMS.includes(k)) bad.push(t + '：許さない公理 ' + k);
    const key = ['propext', 'Quot.sound', 'Classical.choice'].map((k) => ax.includes(k) ? '1' : '0').join('');
    if (key === '000') a.none++; else if (key === '100') a.p++; else if (key === '110') a.pq++; else if (key === '111') a.pqc++; else bad.push(t + '：数えない公理の組 ' + ax.join(','));
  }
  for (const t of seen.keys()) if (!c.all.includes(t)) bad.push('監査にだけある名 ' + t);
  const L = axiomLines(a);
  for (const w of L.ja) if (!x.readme.includes(w)) bad.push('README.md：' + w);
  for (const w of L.en) if (!x.readmeEn.includes(w)) bad.push('README.en.md：' + w);
  return { bad, a };
}

function report(name, bad) {
  if (bad.length) { console.log('FAIL ' + name); for (const b of bad) console.log('  - ' + b); return false; }
  console.log('OK   ' + name);
  return true;
}

function breakAll(x, out) {
  const clone = () => JSON.parse(JSON.stringify(x));
  const mut = (f) => { const y = clone(); f(y); return y; };
  const C = MODULES[0];
  const ways = [
    ['sorry を一つ入れる', mut((y) => { y.lean[C] = y.lean[C].replace(':= by\n  decide', ':= by\n  sorry'); })],
    ['公理を一つ宣言する', mut((y) => { y.lean[MODULES[1]] += '\naxiom lineage : True\n'; })],
    ['native_decide を使う', mut((y) => { y.lean[C] = y.lean[C].replace('by decide', 'by native_decide'); })],
    ['もとの置き場の名を書く', mut((y) => { y.lean[C] += '\n-- LeanAllPapers\n'; })],
    ['手元のパスを書く', mut((y) => { y.lean[C] += '\n-- ~/workspace/notes\n'; })],
    ['外から取り込む', mut((y) => { y.lean[C] = 'import Mathlib\n' + y.lean[C]; })],
    ['開示を消す', mut((y) => { y.lean[MODULES[1]] = y.lean[MODULES[1]].replace('Claude is not', 'Claude is'); })],
    ['定理を一つ足して README を直さない', mut((y) => { y.lean[MODULES[1]] = y.lean[MODULES[1]].replace('end TenkiKenriRyu', 'theorem one_more : True := trivial\n\nend TenkiKenriRyu'); })],
    ['README の定理の数を違える', mut((y) => { y.readme = y.readme.replace(/\| 定理 \| (\d+)/, (s, n) => '| 定理 | ' + (Number(n) + 1)); })],
    ['英語の README の年表の数を違える', mut((y) => { y.readmeEn = y.readmeEn.replace(/(\d+) on the chronology/, (s, n) => (Number(n) + 1) + ' on the chronology'); })],
    ['README に在らない Lean の名を書く', mut((y) => { y.readme = y.readme.replace('`TenkiKenriRyu.table_chain`', '`TenkiKenriRyu.table_sorted`'); })],
    ['依存を足す', mut((y) => { y.lean['lakefile.lean'] += '\nrequire mathlib from git "x"\n'; })],
    ['toolchain を変える', mut((y) => { y.lean['lean-toolchain'] = 'leanprover/lean4:v4.16.0\n'; })],
    ['CI の履歴を浅くする', mut((y) => { y.workflow = y.workflow.replace('fetch-depth: 0', 'fetch-depth: 1'); })],
    ['年表の行を一つ消す', mut((y) => { y.lean[C] = y.lean[C].replace(/\n  ⟨12, 8,[^\n]*/, ''); })],
  ];
  let ok = true;
  for (const [name, y] of ways) { const r = staticVerdict(y).bad.length > 0; if (!r) ok = false; console.log((r ? 'OK   ' : 'FAIL ') + '壊すと落ちる：' + name); }
  /* 年表の行を壊す。履歴は本物を読む。 */
  const R = staticVerdict(x).R;
  const rowWays = [
    ['件数を一つ違える', R.map((r) => r.month === 12 && r.day === 1 ? { ...r, count: r.count + 1 } : r)],
    ['最初のコミットを同じ日の別のものにする', R.map((r) => r.month === 12 && r.day === 3 ? { ...r, commit: '53c5e9e' } : r)],
    ['時刻を一秒ずらす', R.map((r) => r.month === 12 && r.day === 15 ? { ...r, time: [8, 53, 26] } : r)],
    ['日を一日ずらす', R.map((r) => r.month === 12 && r.day === 10 ? { ...r, day: 9 } : r)],
    ['ほかのリポジトリの行に件数を付ける', R.map((r) => r.repo === 'profile' ? { ...r, count: 1 } : r)],
  ];
  for (const [name, rr] of rowWays) { const r = historyVerdict(rr, git).bad.length > 0; if (!r) ok = false; console.log((r ? 'OK   ' : 'FAIL ') + '壊すと落ちる：' + name); }
  const noSnap = historyVerdict(R, () => { throw new Error('x'); }).bad.length > 0;
  if (!noSnap) ok = false;
  console.log((noSnap ? 'OK   ' : 'FAIL ') + '壊すと落ちる：稿のコミットが履歴に無い');
  if (out !== null) {
    const t0 = counts(x).all[0];
    const axWays = [
      ['監査の出力に sorryAx が出る', out.replace(/'([^']+)' does not depend on any axioms/, "'$1' depends on axioms: [sorryAx]")],
      ['監査の出力から定理が一つ欠ける', out.split('\n').filter((l) => !l.startsWith("'" + t0 + "'")).join('\n')],
      ['監査の出力に誤りの行が出る', out + "\nerror: unknown constant\n"],
      ['公理の組の数を README と違える', out.replace(/'([^']+)' does not depend on any axioms/, "'$1' depends on axioms: [propext]")],
    ];
    for (const [name, o] of axWays) { const r = axiomVerdict(x, o).bad.length > 0; if (!r) ok = false; console.log((r ? 'OK   ' : 'FAIL ') + '壊すと落ちる：' + name); }
  }
  return ok;
}

function main() {
  const args = process.argv.slice(2);
  const x = load();
  const s = staticVerdict(x);
  if (args[0] === '--audit-src') { if (s.bad.length) { report('Lean の形式化', s.bad); process.exit(1); } process.stdout.write(auditSource(s.c)); return; }
  let ok = report('Lean の形式化：定理 ' + s.c.total + '（年表 ' + s.c.chronology + '、条件の模型 ' + s.c.conditions + '）、証明を飛ばす手立てと公理の宣言が無い、取り込みは自前だけ、README の数と名', s.bad);
  const h = historyVerdict(s.R, git);
  ok = report('年表の ' + s.R.length + ' 行が、稿のコミット ' + SNAPSHOT.slice(0, 7) + ' までの履歴と合う（件数・最初のコミット・時刻、日本時間）', h.bad) && ok;
  for (const n of h.notes) console.log('     ' + n);
  const ai = args.indexOf('--axioms');
  const out = ai >= 0 ? fs.readFileSync(args[ai + 1], 'utf8') : null;
  if (out !== null) { const v = axiomVerdict(x, out); ok = report('公理監査：' + s.c.total + ' 定理のすべてが ' + ALLOWED_AXIOMS.join('・') + ' の内（使わない ' + v.a.none + '、propext だけ ' + v.a.p + '、propext と Quot.sound ' + v.a.pq + '、三つすべて ' + v.a.pqc + '）、README の数と同じ', v.bad) && ok; }
  if (args.includes('--break')) ok = breakAll(x, out) && ok;
  process.exit(ok ? 0 : 1);
}

if (require.main === module) main();
module.exports = { theorems, counts, rows, staticVerdict, historyVerdict, axiomVerdict, auditSource };
