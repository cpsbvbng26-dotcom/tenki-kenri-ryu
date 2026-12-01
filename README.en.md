# Tenki Kenri-ryū

[日本語](README.md)

Heaven's Moment, the Sword's Reason.

This is the repository of the site that carries Takuya Nemoto's self-given name, Master of Reason of Tenki Kenri-ryū (天機剣理流), with its meanings, five principles, lore and notices.
The site is https://tenki-kenri-ryu.vercel.app/.

## No encouragement of violence

Tenki Kenri-ryū does not encourage violence.
The sword, cutting, the blade and the forms are metaphors for judgment and self-correction, not for harming anyone.

## What this is, and what it is not

A text of a self-given name, with the thought and the lore attached to it.
It is not a martial arts class, not the office of a school, and not a guide to training.
It has no relation to any existing school or organisation, and no one has approved it.
No lineage, transmission document or pedigree is claimed; no members are sought, no fee is taken, no certificate is issued, nothing is taught and nothing is handed on.
The sword is a metaphor: no real blade is held, and no training with blades is recommended.
No claim is made about any benefit to health, mind or spirit.
The Lore page is fiction, not a claim of fact.
The details are on the site's [Notices](https://tenki-kenri-ryu.vercel.app/legal.en.html) page.

## Where the name came from

The name Tenki Kenri-ryū first appears in the record on 2026-09-15.
The opening line of CLAUDE.md in the repository solitary-school reads 「「独我流」天機剣理流格闘術」.
On 2026-12-01 the name was raised as the self-given name of a school, and this site was set up.

## Contents

- `src/*.md`: the text of the pages (Japanese). `src/*.en.md` are the English pages.
- `build.js`: builds `site/` from `src/`. The picture at the head is computed here from φ. No dependencies.
- `assets/style.css`: the whole of the look.
- `site/`: the pages served. Generated; not edited by hand.
- `data/lastmod.json`: the ledger of lastmod dates for the sitemap. Written by `node build.js`.
- The Search Console verification value goes in one place, `GSC` in `build.js`; while it is empty, no meta tag is written. The IndexNow key is also in `build.js`; it is a public value.
- `verification/`: the checks, and the copies they read (statutes, the record of experience, SHA-256 of the canonical copies).

## Building and checking

```
node build.js                              # rebuild site/ from src/
node verification/check.js                 # text, notices, the lore block, counts, copies, generated files (--break)
node verification/check.js --online        # match the quotations of experience against the records on GitHub
node verification/check_browser.js         # open every page in Chromium (--break)
```

## Use of a language model

The text and code of this repository were written by the operator with the help of Claude Code (Anthropic).
Claude is not an author.
Nothing written by anyone other than the operator is given to any language model.

## Licence

Text and figures under CC BY 4.0 (`LICENSE`); code under the MIT licence (`LICENSE-CODE`).

## Reporting an error

Errors are received through the [error report form](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/issues/new?template=error-report.yml).
Issues are public.
