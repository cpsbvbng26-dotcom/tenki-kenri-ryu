<div align="center">

# Tenki Kenri-ryū

> Heaven's Moment, the Sword's Reason.

<sub>Type: Entertainment · Status: Running</sub>

[日本語](README.md) ｜ **English**

</div>

This is the repository of the site of Tenki Kenri-ryū (天機剣理流), a martial art created by Takuya Nemoto.
It carries the founding idea, the precepts, the body art, training, the forms beat by beat, the stage guide, theory, chivalry, a chronology, a glossary, aesthetics and notices.
The self-given name is Tenki Kenshi (天機剣士) of Tenki Kenri-ryū. Takuya Nemoto changed it from Master of Reason (理主) on 2026-12-23.
The site is [tenki-kenri-ryu.vercel.app](https://tenki-kenri-ryu.vercel.app/).

## No encouragement of violence

Tenki Kenri-ryū does not encourage violence.
The sword, the cut and the forms are words for the reason that governs the body and for training; they are not for harming anyone.

## What this is, and what it is not

Tenki Kenri-ryū is a martial art created by Takuya Nemoto.
It is not a traditional school and belongs to the lineage of no school.
The Takuya Nemoto of this site is the holder of ORCID 0009-0000-1406-0547, and is unrelated to anyone else of the same name.
It is not a martial arts class or the office of a school; it teaches no individual and opens no place of training.
It has no relation to any existing school or organisation, and no one has approved it.
No lineage, transmission document or pedigree is claimed; no members are sought, no fee is taken, no certificate is issued, nothing is taught and nothing is handed on.
It is not an organisation and has no legal personality. Takuya Nemoto may entrust the task of keeping the site and the repository (the keeper) to one person. The keeper is neither a rank nor a succession. At present there is no keeper.
Training is empty-handed: no real blade is held, and no training with blades is recommended.
Training in the body art carries a risk of injury. Training with a partner, throws, ground techniques and breakfalls are done under a qualified instructor.
No claim is made about any benefit to health, mind or spirit.
The details are on the site's [Disclaimer](https://tenki-kenri-ryu.vercel.app/legal.en.html) page.

## Machine checking (Lean 4)

The chronology of the paper, and the conditions this site sets on itself, are written in Lean 4 and checked by machine.
On every push and pull request, the CI job "[Lean](.github/workflows/lean.yml)" builds them again and checks the counts, the axioms and the chronology again.
They are in [`lean/`](lean/).

What is checked reaches implications from the definitions and premises, countermodels, that the conditions hold together (consistency), and the agreement of dates and numbers.
It does not show that the conditions or the chronology are true. It is neither a peer review nor an approval.
The build passes. There are 0 sorry, admit or own axioms. On every push and pull request, CI builds it again and checks it.

Checked:

- Table 2 of the paper: every one of the 10 rows is a valid date and time of 2026, and the rows are in strictly increasing order of time
- Table 2 of the paper: the first appearance of the name (2026-09-15 17:01:02) comes before every other row, and 77 days pass from it to the day the name was set up as a creative martial art (2026-12-01)
- Counts of table 2: the 8 rows add to 171, and to 180 with the 3 days outside the table. Sums only
- Section 3.2 of the paper: the UTC times of the two commits fall on 2026-09-15 and 2026-09-16 in Japan time
- Conditions of the site: being a creative martial art, not recommending violence, and having no lineage, no tie to a school, no ranks or licences, no recruiting of members, no fees, no succession and no real blade hold together, and fix the value of every field
- Conditions of the site: without the lineage condition, the other eight do not exclude a claim of lineage
- Chronology and lineage: with the same chronology, one world claims a lineage and another does not. Provenance is not lineage
- Chronology and history: the 8 rows of this repository match the number of commits of the day, the first commit and its time in the git history. This is checked outside Lean, by `verification/check_lean.js`

Not checked:

- That the records behind the chronology are authentic. The git history is a premise of the check, not its object
- The history of the 2 rows in other repositories. They are checked only when their clones sit next to this one, and not in CI
- That the pages keep the conditions. This is checked by `verification/check.js`, by the words of the pages, not by Lean
- The propositions of the theory and system pages. Only the chronology and the conditions are written in Lean
- That the techniques and the training work as a martial art, or any comparison with traditional martial arts

| Item | Result |
| --- | --- |
| Theorems | 14 (9 on the chronology, 5 on the model of the conditions) |
| Build | Passes with Lean 4.15.0. No dependencies (no Mathlib) |
| sorry, admit, own axioms | 0 |
| Axiom audit | `#print axioms` for all 14; every one stays within propext, Quot.sound and Classical.choice |
| Chronology and history | The 10 rows of table 2 of the paper are copied into Lean, and `verification/check_lean.js` compares them with the git history |
| Scope | The form and order of the dates of the chronology, the conversion to Japan time, that the conditions hold together, and that the chronology does not settle a lineage |
| Not shown | That the records are authentic, that the art works as a martial art, or any comparison with traditional martial arts. Nor is it a peer review |

In the axiom audit, 12 use no axiom, 0 use propext only, 0 use propext and Quot.sound, and 2 use all three.
The rows of the chronology are a copy of table 2 of the paper ([DOI 10.5281/zenodo.25253067](https://doi.org/10.5281/zenodo.25253067)).
For the 8 rows in this repository, the check reads the history up to the commit `efc95fc` of section 2.1 of the paper, and finds that the number of commits of the day, the first commit and its time are those of the row.
On a day with several commits in the same second, the first is the one that is an ancestor of all the others, as in the paper.
The 2 rows in other repositories are checked only when their clones sit next to this one. CI has no such clones, so CI does not check them.
The model of the conditions copies the conditions the site writes. Whether the pages keep them is checked by `verification/check.js`, by the words of the pages, not by Lean.
The paper's text does not contain the Lean text. The Lean text is a separate writing of the paper's chronology.
Claude Code (Anthropic) wrote the Lean text at Takuya Nemoto's request. Claude is not an author.

| Paper or site | Lean name | What Lean checked |
| --- | --- | --- |
| Table 2 | `TenkiKenriRyu.table_valid` | Every row is a valid date and time of 2026 |
| Table 2 | `TenkiKenriRyu.table_chain` | The rows are in strictly increasing order of time |
| Table 2 | `TenkiKenriRyu.first_appearance_precedes_all` | The first appearance of the name (2026-09-15 17:01:02) comes before every other row |
| Table 2 | `TenkiKenriRyu.founding_gap` | 77 days from the first appearance to the day the name was set up as a creative martial art (2026-12-01) |
| Counts of table 2 | `TenkiKenriRyu.counts_total` | The counts of the 8 rows add to 171, and to 180 with the 3 days outside the table. Sums only |
| Section 3.2 | `TenkiKenriRyu.first_appearance_in_jst` | The UTC times of the two commits fall on 2026-09-15 and 2026-09-16 in Japan time |
| Section 3.2 | `TenkiKenriRyu.same_utc_day_different_jst_day` | Two times on the same UTC day fall on different days in Japan time |
| Conditions of the site | `TenkiKenriRyu.conditions_consistent` | Being a creative martial art, not recommending violence, and having no lineage, no tie to a school, no ranks or licences, no recruiting of members, no fees, no succession and no real blade can hold together |
| Conditions of the site | `TenkiKenriRyu.conditions_determine` | The conditions fix the value of every field |
| Conditions of the site | `TenkiKenriRyu.lineage_condition_needed` | Without the lineage condition, the other eight do not exclude a claim of lineage |
| Chronology and lineage | `TenkiKenriRyu.chronology_does_not_settle_lineage` | With the same chronology, one world claims a lineage and another does not (a countermodel). Provenance is not lineage |

## Taking part

Readers can take part through GitHub issues and Discord, from the age of 18.
The rules are on the site's [Participation rules](https://tenki-kenri-ryu.vercel.app/sanka.en.html) page.
There are two issue forms: Report an error (`error-report.yml`) and Challenge to the system (`challenge.yml`).
Discord: one server is shared with one other site run by the operator, with a room for each site. The invitation is https://discord.gg/FmYRTTCNq.
Posts are given to no language model.

## Where the name came from

The name Tenki Kenri-ryū first appears in the record on 2026-09-15.
The first record is the page on Dokuga-ryū, notes/solitary-school.html, on the profile site (the repository cpsbvbng26-dotcom); its title is 「独我流 —— 天機剣理流格闘術」 (commit b64d37c, Japan time).
From the next day, 2026-09-16 (Japan time), the opening line of CLAUDE.md in the repository solitary-school reads 「「独我流」天機剣理流格闘術」 (commit 68c86e6).
On 2026-12-01 the name was raised as the name of a created martial art, and this site was set up.

## The paper

A paper that checks the founding of this site against its dates and change records is deposited on Zenodo as a preprint, with DOI [`10.5281/zenodo.25253067`](https://doi.org/10.5281/zenodo.25253067).
Its title is in Japanese.
It has not been peer reviewed.
The same record contains Edition 1 of the book (Japanese and English) as a primary source.

## Preservation

Software Heritage saved this repository at 13:36 (UTC) on 2026-12-23.
The snapshot is `swh:1:snp:f92b4f15126fa2f063cb7a298e3494926b30ba9d`.
Main at that time was `swh:1:rev:1b7846adbcaef792b5b3d288dbf8315a4852df05`.
The save was requested through Save code now. Claude chose what to request, and the request was made on the operator's side.
A save keeps the code. It is neither a peer review nor an index.

## Pages

| Page | Source | Contents |
| --- | --- | --- |
| Top | `src/index.en.md` | Related works, no encouragement of violence, the founding idea, the precepts (four-character plaques), the name, strength, notices first |
| Theory | `src/riron.en.md` | What strength means, how the theory is written, where the words come from, one reason, the four domains and one reason, how the five rules work, nothing hidden, a critique of transmission |
| System | `src/taikei.en.md` | Kinds of statement, the model, definitions, postulates, propositions with proofs, hypotheses with failure conditions, norms, where the techniques stand, limits |
| Body art | `src/taijutsu.en.md` | Design, the three ranges, the nine fundamentals, the four domains, the line of the sword and of the body, the inner method. Figures drawn from numbers by `build.js` |
| Training | `src/keiko.en.md` | Stages, five solo forms, five paired forms, paired practice, application, kiwami, how training is learned, daily practice |
| Forms, beat by beat | `src/kata.en.md` | The forms divided into beats; for each form, the precept, fundamentals and System statements; the order of the forms; the run-through, with a figure of its floor line |
| Stage guide | `src/dan.en.md` | For each stage of training, what is practised, the marker for moving on, common breaks and how to check; going back a stage; stages are not ranks. A figure of the stages |
| Way | `src/ryuha.en.md` | The name, the founding idea, the origin of the precepts (`OKITE` in `build.js`), symbols and origins, the meaning of the characters, sources in experience |
| Chivalry | `src/kishido.en.md` | Handbooks of chivalry, the gap between ideal and reality, Jünger, seven virtues, what is rejected, sources |
| Chronology | `src/ayumi.en.md` | A timeline of dated records only (`AYUMI` in `build.js`), what it leaves out, what comes next. A chronology figure |
| Glossary, Aesthetics, Questions, About | `src/yougo.en.md`, `src/bigaku.en.md`, `src/faq.en.md`, `src/about.en.md` | Definitions, beauty, common questions, where to start and how it is made |
| Disclaimer, Legality, Terms, Privacy, Requests, Participation rules, Official fan club draft, Revision policy, Names and rights, Design | `src/legal.en.md` and the others | Policies. Legality is built from the table in `verification/legal-matrix.json`, with statutory phrases from `verification/statutes-texts.json` |

## Contents

- `src/*.md`: the text of the pages (Japanese). `src/*.en.md` are the English pages.
- `build.js`: builds `site/` from `src/`. The picture at the head is computed here from φ. No dependencies.
- `assets/style.css`: the whole of the look.
- `site/`: the pages served. Generated; not edited by hand.
- `data/lastmod.json`: the ledger of lastmod dates for the sitemap. Written by `node build.js`.
- The Search Console verification values go in one place, `GSC` in `build.js`, one per Google account; while it is empty, no meta tag is written. The IndexNow key is also in `build.js`; it is a public value.
- `verification/`: the checks, and the copies they read (statutes and service terms, the legality table, identifiers of related works, the record of experience, SHA-256 of the canonical copies).
- `tools/live.js`, `tools/ua.js`: the tool comparing the live site with main; identical, byte for byte, to the files of the same name in cpsbvbng26-dotcom. What it compares is set in `tools/live.json`.
- `docs/legal-audit-2026-12-01.md`: the record of the legal audit.
- The share card (`site/og.png`) and the change feed (`site/feed.xml`) are also made by `build.js`.

## Building and checking

```
node build.js                              # rebuild site/ from src/
node verification/check.js                 # text, notices, precepts, counts, statutes, sources, copies, generated files (--break)
node verification/check.js --online        # match quotations, statute and terms copies, and identifiers against the records on GitHub
node verification/check_browser.js         # open every page in Chromium (--break)
node tools/live.js                         # compare the live site with main
(cd lean && lake build)                    # build the Lean text (Lean 4.15.0, no dependencies)
node verification/check_lean.js           # Lean counts, words, README, chronology and history (--break)
```

| Job | When | What it checks |
| --- | --- | --- |
| Checks (`check.yml`) | every push and PR | `check.js` (--break, --online) and `check_browser.js` (--break) |
| Live site (`live.yml`) | after a push to main, and daily | whether the live site serves what `site/` on main holds; opens an issue on a difference and closes it when they match |
| Lean (`lean.yml`) | every push and PR | builds `lean/` and runs `check_lean.js` (counts, words, README, chronology and history, axiom audit, --break) |
| IndexNow (`indexnow.yml`) | after a push to main | announces changed pages |
| Intake (`checked-intake.yml`, `empty-issue.yml`) | on each issue | copies identical to the canonical files in cpsbvbng26-dotcom |

## Use of a language model

The text and code of this repository were written by the operator with the help of Claude Code (Anthropic).
Claude is not an author.
On 2026-12-12, at the operator's request, Muse (Meta) restyled the top of the README.
Nothing written by anyone other than the operator is given to any language model.

## Licence

Text and figures under CC BY 4.0 (`LICENSE`); code under the MIT licence (`LICENSE-CODE`).
Phrases quoted from statutes and from the texts of others, such as the terms of the services used, are not under CC BY 4.0.
Statutes are not the subject of copyright under Article 13 of the Copyright Act of Japan; the texts of others belong to their rights holders.

## Reporting an error

Errors are received through the [error report form](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/issues/new?template=error-report.yml).
Issues are public.
