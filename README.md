<div align="center">

# 天機剣理流

> 天の機を、剣の理で断つ。

<sub>種類：エンターテインメント　状態：運営中</sub>

**日本語** ｜ [English](README.en.md)

</div>

根本卓哉が創った創作武術、天機剣理流のサイトのリポジトリです。
理念・流の掟・体術・稽古・型の譜・段の目安・理論・騎士道・あゆみ・用語・美学・断りを置きます。
名乗りは「天機剣士」です。2026-12-23 に、根本卓哉が「天機剣理流理主」から改めました。
サイトは [tenki-kenri-ryu.vercel.app](https://tenki-kenri-ryu.vercel.app/) です。

## 暴力を推奨しない

天機剣理流は、暴力を推奨するものではありません。
剣・斬り・型は、身を律する理と稽古の言葉であり、人を傷つけるためのものではありません。

## 何であって、何でないか

天機剣理流は、根本卓哉が創った創作武術です。
伝統の流派ではなく、どの流派の系譜にも属しません。
このサイトの根本卓哉は、ORCID 0009-0000-1406-0547 の根本卓哉です。同姓同名の別の方とは関係がありません。
武術の教室でも、流派の窓口でもなく、個人に教えることも、稽古の場を開くこともしません。
既存のどの流派とも、どの団体とも関係がなく、どこの承認も受けていません。
系譜も伝書も由緒も名乗らず、会員を募らず、費用を取らず、免状を出さず、教えず、継がせません。
団体ではなく、法人格もありません。サイトとリポジトリを守る役（守り手）を、根本卓哉が一人に託すことがあります。守り手は位でも継承でもありません。いまは守り手はいません。
稽古は素手で行い、実の刃物を持たず、刃物を使う稽古も勧めません。
体術の稽古には、けがの危険があります。相手と組む稽古・投げ・寝技・受身は、資格のある指導者のもとで行うものです。
健康・心身・霊的な面での働きを、何も主張しません。
詳しくは、サイトの[免責事項](https://tenki-kenri-ryu.vercel.app/legal.html)の頁にあります。

## 機械検証（Lean 4）

稿の年表と、このサイトが自らに置く条件を、Lean 4 で書き、機械で確かめています。
push と PR のたびに、CI の仕事「[Lean](.github/workflows/lean.yml)」が組み直し、数と公理と年表を確かめ直します。
置き場は [`lean/`](lean/) です。

| 項目 | 結果 |
| --- | --- |
| 定理 | 14（年表 9、条件の模型 5） |
| ビルド | Lean 4.15.0 で通る。依存は無い（Mathlib を使わない） |
| sorry・admit・独自の axiom | 0 |
| 公理監査 | 14 のすべてに `#print axioms` を出し、propext・Quot.sound・Classical.choice の内にある |
| 年表と履歴 | 稿の表 2 の 10 行を Lean に写し、`verification/check_lean.js` が git の履歴と突き合わせる |
| 範囲 | 年表の日付の形と並び、日本時間への換算、条件が同時に成り立つこと、年表が系譜を決めないこと |
| 示さないこと | 史料が本物であること、武術として効くこと、伝統武術との比べ。査読でもない |

公理監査の内訳は、公理を一つも使わないもの 12、propext だけ 0、propext と Quot.sound 0、三つすべて 2 です。
年表の行は、稿（[DOI 10.5281/zenodo.25253067](https://doi.org/10.5281/zenodo.25253067)）の表 2 の写しです。
このリポジトリの 8 行は、稿の 2.1 節のコミット `efc95fc` までの履歴で、その日のコミットの数・最初のコミット・時刻が行と同じことを確かめます。
同じ秒に複数のコミットがある日は、その中で他のすべての祖先にあたるものを最初とします。稿と同じ取り方です。
ほかのリポジトリの 2 行は、その複製が隣にあるときだけ確かめます。CI には無いので、CI では確かめません。
条件の模型が写すのは、サイトが書いている条件です。頁がその条件を守っているかは、Lean ではなく `verification/check.js` が頁の文と語で確かめます。
稿の本文に、Lean は入っていません。Lean は、稿の年表を、別に書いたものです。
Lean の文は、根本卓哉の求めで Claude Code（Anthropic）が書きました。Claude は著者ではありません。

| 稿・サイト | Lean の名 | Lean が確かめたこと |
| --- | --- | --- |
| 表 2 | `TenkiKenriRyu.table_valid` | どの行も 2026 年の正しい日付と時刻である |
| 表 2 | `TenkiKenriRyu.table_chain` | 行は時の順に、狭義に並ぶ |
| 表 2 | `TenkiKenriRyu.first_appearance_precedes_all` | 名の初出（2026-09-15 17:01:02）が、ほかのすべての行より前にある |
| 表 2 | `TenkiKenriRyu.founding_gap` | 名の初出から、創作武術の名として立てた日（2026-12-01）まで 77 日 |
| 表 2 の件数 | `TenkiKenriRyu.counts_total` | 8 行の件数の和が 171。表の外の 3 日を足すと 180。足し算だけ |
| 3.2 節 | `TenkiKenriRyu.first_appearance_in_jst` | 二つのコミットの UTC の時刻を日本時間に直すと、2026-09-15 と 2026-09-16 になる |
| 3.2 節 | `TenkiKenriRyu.same_utc_day_different_jst_day` | UTC では同じ日の二つが、日本時間では別の日になる |
| サイトの条件 | `TenkiKenriRyu.conditions_consistent` | 創作武術であること、暴力を推奨しないこと、系譜・流派との関係・位と免状・会員の募集・費用・継承・実の刃物が無いことは、同時に成り立つ |
| サイトの条件 | `TenkiKenriRyu.conditions_determine` | その条件は、どの欄の値も一つに決める |
| サイトの条件 | `TenkiKenriRyu.lineage_condition_needed` | 系譜の条件を除くと、残りの八つでは系譜の主張を除けない |
| 年表と系譜 | `TenkiKenriRyu.chronology_does_not_settle_lineage` | 同じ年表で、系譜を主張する世界としない世界がある（反例模型）。来歴は系譜ではない |

## 参加

参加できるのは 18 歳以上の読者です。GitHub の issue と Discord で参加できます。
決まりは、サイトの[参加の規程](https://tenki-kenri-ryu.vercel.app/sanka.html)にあります。
issue の様式は二つです。誤りの知らせ（`error-report.yml`）と、体系の言明への挑戦（`challenge.yml`）です。
Discord は、運営者のほかの一つのサイトと一つのサーバーを使い、部屋を分けます。招待リンクは https://discord.gg/FmYRTTCNq です。
書き込みは、どの言語モデルにも渡しません。

## 名の由来

天機剣理流という名が最初に記録に出たのは、2026-09-15 です。
最初の記録は、プロフィールのサイト（リポジトリ cpsbvbng26-dotcom）の独我流の頁 notes/solitary-school.html で、題は「独我流 —— 天機剣理流格闘術」です（コミット b64d37c、日本時間）。
リポジトリ solitary-school の CLAUDE.md の冒頭には、翌日の 2026-09-16（日本時間）から、「「独我流」天機剣理流格闘術」とあります（コミット 68c86e6）。
2026-12-01 に、この名を創作武術の名として立て、このサイトを置きました。

## 稿

このサイトの成立を、日付と変更の記録で確かめた稿を、Zenodo にプレプリントとして置いています。
題は「創作武術の成立の事例研究 ―― 天機剣理流の一次資料と、公開の版管理の履歴による来歴の検証」で、DOI は [`10.5281/zenodo.25253067`](https://doi.org/10.5281/zenodo.25253067) です。
査読は受けていません。
同じ記録に、本の第1版（日英）を一次資料として添えています。

## 頁

| 頁 | 元 | 中身 |
| --- | --- | --- |
| はじめ | `src/index.md` | 関連する著作、暴力を推奨しない旨、理念、流の掟（四字の額）、名乗り、強さ、断りの要点 |
| 理論 | `src/riron.md` | 強さの意味、理論の書き方、言葉の出所、一つの理、四つの技域と一つの理、五つの書き方の仕組み、隠していないこと、伝承の批判 |
| 体系 | `src/taikei.md` | 言明の種類、模型、定義、公準、証明つきの命題、崩れる条件つきの仮説、規範、技の位置、限り |
| 体術 | `src/taijutsu.md` | 設計、三つの間、基本の要九項、四つの技域、剣の線と体の線、心法。図は `build.js` が数から描く |
| 稽古 | `src/keiko.md` | 稽古の段、一人型五本、相対型五本、相対稽古、応用、極、稽古の学び方、日々の稽古 |
| 型の譜 | `src/kata.md` | 型を拍に分けた譜、型ごとの掟・要・体系の言明、型の順、通し。通しの演武線の図 |
| 段の目安 | `src/dan.md` | 稽古の段ごとの、稽古すること・進む目安・よくある崩れ・確かめ方、段を戻ること、段と位の違い。段の図 |
| 流儀 | `src/ryuha.md` | 名乗り、理念、流の掟の由来（`build.js` の `OKITE`）、象徴と由来、名の由来、字義、経験の典拠 |
| 騎士道 | `src/kishido.md` | 騎士道の手引き、理想と現実の隔たり、ユンガー、七つの徳、退けるもの、典拠 |
| あゆみ | `src/ayumi.md` | 日付のある記録だけの年表（`build.js` の `AYUMI`）、書かないもの、これから。あゆみの図 |
| 用語・美学・問い・このサイトについて | `src/yougo.md`・`src/bigaku.md`・`src/faq.md`・`src/about.md` | 言葉の定め、美しさ、よくある問い、読む順と作り方 |
| 免責事項・適法性の説明・利用規約・個人情報の取り扱い・求めと連絡・参加の規程・オフィシャルファンクラブの案・改訂の方針・名称と権利・意匠 | `src/legal.md`・`src/legality.md`・`src/terms.md`・`src/privacy.md`・`src/requests.md`・`src/sanka.md`・`src/fanclub.md`・`src/kaitei.md`・`src/names.md`・`src/design.md` | 決まり。適法性の説明は `verification/legal-matrix.json` の表から組み、条文の句は `verification/statutes-texts.json` の写しから引く |
| 英語の頁 | `src/<名>.en.md` | 日本語の頁ごとの英語の訳。食い違う場合は日本語版が優先されます |

## 中身

- `src/*.md`：頁の文（日本語）。`src/*.en.md` が英語の頁です。
- `build.js`：`src/` から `site/` を組みます。頭の絵は、ここで φ から計算して描きます。依存はありません。
- `assets/style.css`：見た目のすべてです。
- `site/`：配る頁です。生成物なので、手で直しません。
- `data/lastmod.json`：地図（sitemap.xml）の lastmod の控えです。`node build.js` が書きます。
- Search Console の所有の確かめの値は、`build.js` の `GSC` の一か所に、Google アカウントごとに並べて入れます。空のあいだは meta を置きません。IndexNow の鍵も `build.js` にあり、伏せる必要のない値です。
- `verification/`：検査と、検査が読む写し（条文と規約・適法性の表・関連する著作の番号・経験の典拠・正本の写しの SHA-256）です。
- `tools/live.js`・`tools/ua.js`：公開中のサイトが main と同じかを比べる道具です。cpsbvbng26-dotcom の同じ名のファイルと一字一句同じで、比べる先は `tools/live.json` です。
- `docs/legal-audit-2026-12-01.md`：法令の点検の記録です。
- 共有のカード（`site/og.png`）と変更の知らせ（`site/feed.xml`）も、`build.js` が作ります。

## 組み立てと検査

```
node build.js                              # src/ から site/ を作り直す
node verification/check.js                 # 文・断り・流の掟・数・条文・典拠・写し・生成物（--break で壊して確かめる）
node verification/check.js --online        # 経験の典拠・条文と規約の写し・関連する著作の番号を GitHub の記録と突き合わせる
node verification/check_browser.js         # Chromium で全頁を開く（--break で壊して確かめる）
node tools/live.js                         # 公開中のサイトが main と同じかを比べる
(cd lean && lake build)                    # Lean の形式化を組む（Lean 4.15.0、依存なし）
node verification/check_lean.js           # Lean の数・語・README・年表と履歴（--break で壊して確かめる）
```

| 仕事 | いつ | 何を見るか |
| --- | --- | --- |
| 検査（`check.yml`） | push と PR のたび | `check.js`（--break、--online）と `check_browser.js`（--break） |
| 公開中のサイト（`live.yml`） | main への push のあとと、毎日 | 公開中のサイトが main の `site/` と同じか。違えば issue を開き、そろえば閉じる |
| Lean（`lean.yml`） | push と PR のたび | `lean/` を組み、`check_lean.js`（数・語・README・年表と履歴、公理監査、--break） |
| IndexNow（`indexnow.yml`） | main への push のあと | 変わった頁を知らせる |
| 受付（`checked-intake.yml`・`empty-issue.yml`） | issue のたび | cpsbvbng26-dotcom の正本と同じ写し |

## 言語モデルの利用

このリポジトリの文とコードは、運営者が Claude Code（Anthropic）の手を借りて書きました。
Claude は著者ではありません。
2026-12-12 に、運営者の求めで、Muse（Meta）が README の冒頭の意匠を整えました。
運営者のほかの人が書いたものは、どの言語モデルにも渡しません。

## ライセンス

文と図は CC BY 4.0（`LICENSE`）、コードは MIT（`LICENSE-CODE`）です。
法令の条文と、サービスの利用規約などほかの者の文から引いた句は、CC BY 4.0 の対象ではありません。
条文は、著作権法第13条により、著作権の目的となりません。ほかの者の文は、それぞれの権利者のものです。

## 誤りの知らせ

[誤りの知らせの様式](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/issues/new?template=error-report.yml)で受けます。
issue は公開されます。
