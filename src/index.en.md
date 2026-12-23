# Tenki Kenri-ryū

{{WORKS}}

## No encouragement of violence

Tenki Kenri-ryū does not encourage violence.
The sword, the cut and the forms are words for the reason that governs the body and for training; they are not for harming anyone.

## The founding idea

Tenki Kenri-ryū takes the sword as its own symbol.
The sword is that which decides right and wrong with a single line.
The body is the sword; judgement is the line of the cut.
Therefore, even empty-handed, one stands, moves and cuts by the reason of the sword.

The meaning of the founding idea and the origins of its symbols are on the [Way](ryuha.en.html) page.

## The precepts of the school

The precepts of the school are five, each held in four characters.

{{OKITE_LIST}}

The origin of each precept is on the [Way](ryuha.en.html#okite) page, the use of the body on the [Body art](taijutsu.en.html) page, and the order of training on the [Training](keiko.en.html) page.

## The self-given name

Takuya Nemoto, {{TITLE}} of Tenki Kenri-ryū

Tenki Kenri-ryū is a martial art created by Takuya Nemoto.
It is not a traditional school and belongs to the lineage of no school.
It was put together from experience of training in a dojo and from the question of solo training ([Sources in experience](ryuha.en.html#sources)).
On that basis, Takuya Nemoto takes the name of {{TITLE}} of Tenki Kenri-ryū (天機剣理流).
{{TITLE}} (天機剣士) is the name of one who practises the reason of the sword of Tenki Kenri-ryū; it is neither a rank nor a lineage title, and hands nothing on.
The sword here is one of reason and symbol, and no real blade is held.
The name was taken on 2026-12-01, and the title was changed to {{TITLE}} on 2026-12-23.

## Where this stands

Tenki Kenri-ryū is a brand that Takuya Nemoto shaped after the sword as a symbol of himself.
It is not a traditional martial art: it has no succession, and it does not compare its strength or standing with traditional arts.
Nor is it a game of make-believe settings: it has a philosophy and precepts, a system and a revision policy, and an account of safety and the law, and Takuya Nemoto answers for it under his own name.

These are the criteria that fix its place, and how it differs from either side.

| Criterion | A game of make-believe settings | Tenki Kenri-ryū | A traditional martial art |
| --- | --- | --- | --- |
| Who bears the name | An imagined figure | Takuya Nemoto under his real name, with the ORCID sentence on every page | A school and its successors |
| Lineage and succession | May tell of an imagined lineage | Has none, and says so | Handed from teacher to student |
| System | Scattered words | Puts its philosophy, precepts, system, terms and revision policy on pages, and never renumbers | Transmitted teachings and a training system |
| Training | None | Centred on a few minutes of daily training alone; training with a partner (the paired forms) is said to belong under a qualified instructor | Training between teacher and student in a dojo |
| Safety and the law | Not considered | Puts the refusal to encourage violence at the head, holds no blade, and sets out the relevant law from copies of the statutes | The norms of a school or an organisation |
| Strength | Spoken of in words alone | Not compared; strength is said only to rest on daily training | Shown in matches or demonstrations |
| Recognition from outside | None | Not sought | Upheld by history and organisations |

What it lacks against a traditional martial art is succession, recognition from outside and training in a dojo.
What puts it above a game of make-believe settings is that a real person answers for it, and that it has a system, safety and an account of the law.

Tenki Kenri-ryū is also to serve as the home of Takuya Nemoto's official fan club.
A member of the fan club is not a student of the school: no technique is taught, and no rank or certificate is given.
No members are sought now. Before the fan club starts, the participation rules, the handling of personal information and the account of legality will be revised first.
What will be decided before it starts is set out in the [Official fan club draft](fanclub.en.html).

## Strength

When this art speaks of strength, it means the working of the body that training aims at.
It is keeping the centre line, measuring the distance, reading the moment, and unbalancing without seizing.
It is not a promise of winning, and it is compared with no other martial art.
How the theory is written, and its limits, are on the [Theory](riron.en.html) page.

## Notices first

- Tenki Kenri-ryū has no relation to any existing school or any organisation. No one has approved it.
- No lineage, transmission document or pedigree is claimed. No members are sought, no fee is taken, no certificate is issued, no individual is taught, and nothing is handed on.
- Readers can take part through GitHub issues and Discord. The rules are on the [Participation rules](sanka.en.html) page.
- Training is empty-handed. No real blade is held, and no training with blades is recommended.
- Training that moves the body is done within the limits of one's own physical condition, after making sure it is safe.
- No claim is made about any benefit to health, mind or spirit.

The details are on the [Disclaimer](legal.en.html) page.

## The range of the machine check

The conditions written in the notices at the head and above are written in Lean 4, together with the chronology of the paper, and checked by machine.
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

Claude Code (Anthropic) wrote the Lean text at Takuya Nemoto's request. Claude is not an author.
It is in [lean/](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/tree/main/lean). The [README](https://github.com/cpsbvbng26-dotcom/tenki-kenri-ryu/blob/main/README.en.md) gives the table of the paper, the site and their Lean names.

## Pages

- [Theory](riron.en.html): what strength means, how the theory is written, where the words come from, the one reason joining the sword, the moment and unbalancing, its own limits, and the critique of transmission
- [System](taikei.en.html): kinds of statement, the model, definitions, postulates, propositions with proofs, hypotheses that can fail, norms, and where the techniques stand
- [Body art](taijutsu.en.html): the design, the three ranges, the nine fundamentals, the four domains, the line of the sword and the line of the body, the inner method, figures
- [Training](keiko.en.html): the order of training, five solo forms, five paired forms, paired practice, application, the final stage, how training is learned, daily practice
- [Forms, beat by beat](kata.en.html): the forms divided into beats, their links to the precepts, fundamentals and System, the order of the forms, the run-through
- [Stage guide](dan.en.html): for each stage of training, what is practised, the marker for moving on, common breaks and how to check
- [Way](ryuha.en.html): the name, the founding idea, the precepts, symbols and origins, the meaning of the characters, sources in experience
- [Chronology](ayumi.en.html): a timeline of dated records only, from the day the name first appeared
- [Chivalry](kishido.en.html): the seven virtues of chivalry the school keeps, with their history and its critique
- [Glossary](yougo.en.html): definitions of the words this art uses
- [Aesthetics](bigaku.en.html): the beauty that follows from the founding idea
- [Questions](faq.en.html): answers to common questions
- [About](about.en.html): where to start, and how the site is made
- [Disclaimer](legal.en.html): safety, what is not guaranteed, what this has no relation to, social media
- [Legality](legality.en.html): the analysis law by law, with statutory phrases
- [Terms of use](terms.en.html)
- [Privacy](privacy.en.html)
- [Requests](requests.en.html)
- [Participation rules](sanka.en.html)
- [Official fan club draft](fanclub.en.html): no members are sought now; what will be decided before it starts
- [Revision policy](kaitei.en.html)
- [Names and rights](names.en.html): the name and title, people of the same name, the name search
- [Design](design.en.html): the design and how its rights are handled
