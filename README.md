# 天機剣理流

[English](README.en.md)

天の機を、剣の理で断つ。

根本卓哉の名乗り「天機剣理流理主」と、その字義・五つの理・設定・断りを置くサイトのリポジトリです。
サイトは https://tenki-kenri-ryu.vercel.app/ です。

## 暴力を推奨しない

天機剣理流は、暴力を推奨するものではありません。
剣・斬る・太刀・型は、判断と自己訂正の比喩で、誰かを傷つけることの比喩ではありません。

## 何であって、何でないか

名乗りと、その名乗りに添えた思索と設定の読み物です。
武術の教室でも、流派の窓口でも、稽古の案内でもありません。
既存のどの流派とも、どの団体とも関係がなく、どこの承認も受けていません。
系譜も伝書も由緒も名乗らず、会員を募らず、費用を取らず、免状を出さず、教えず、継がせません。
剣は比喩で、実の刃物を持たず、刃物を使う稽古も勧めません。
健康・心身・霊的な面での働きを、何も主張しません。
設定の頁は創作で、事実の主張ではありません。
くわしくは、サイトの[断り](https://tenki-kenri-ryu.vercel.app/legal.html)の頁にあります。

## 名の由来

天機剣理流という名が最初に記録に出たのは、2026-09-15 です。
リポジトリ solitary-school の CLAUDE.md の冒頭に、「「独我流」天機剣理流格闘術」とあります。
2026-12-01 に、この名を流派の名乗りとして立て、このサイトを置きました。

## 中身

- `src/*.md`：頁の文（日本語）。`src/*.en.md` が英語の頁です。
- `build.js`：`src/` から `site/` を組みます。頭の絵は、ここで φ から計算して描きます。依存はありません。
- `assets/style.css`：見た目のすべてです。
- `site/`：配る頁です。生成物なので、手で直しません。
- `data/lastmod.json`：地図（sitemap.xml）の lastmod の控えです。`node build.js` が書きます。
- Search Console の所有の確かめの値は、`build.js` の `GSC` の一か所に入れます。空のあいだは meta を置きません。IndexNow の鍵も `build.js` にあり、伏せる必要のない値です。
- `verification/`：検査と、検査が読む写し（条文・経験の典拠・正本の写しの SHA-256）です。

## 組み立てと検査

```
node build.js                              # src/ から site/ を作り直す
node verification/check.js                 # 文・断り・設定の囲み・数・写し・生成物（--break で壊して確かめる）
node verification/check.js --online        # 経験の典拠の引用を GitHub の記録と突き合わせる
node verification/check_browser.js         # Chromium で全頁を開く（--break で壊して確かめる）
```

## 言語モデルの利用

このリポジトリの文とコードは、運営者が Claude Code（Anthropic）の手を借りて書きました。
Claude は著者ではありません。
運営者のほかの人が書いたものは、どの言語モデルにも渡しません。

## ライセンス

文と図は CC BY 4.0（`LICENSE`）、コードは MIT（`LICENSE-CODE`）です。

## 誤りの知らせ

[誤りの知らせの様式](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/issues/new?template=error-report.yml)で受けます。
issue は公開されます。
