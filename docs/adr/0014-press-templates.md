# ADR-0014: Five templates for Flisk Press, three of them without AI

- Status: Accepted (2026-12-30). `daily`, `weekly` and the topic pages are built in [`press/build.mjs`](../../press/build.mjs); what counts as good is [`press/TASTE.md`](../../press/TASTE.md).
- Builds on [ADR 0013](0013-flisk-press-publishes-stories-by-itself.md).

## In short

- A page is a **dark page of thin cards**: the leader large, four beside it, the rest as a ranked list with owner pictures and bars. The owner picked this on 2026-12-30 from three drawn looks (paper magazine, dark product, picture gallery), after rejecting the first one, full-width colour bands, as dated.
- **Who judges the look:** the owner. A change of look is shown as pictures and waits for a pick; the writer's daily review fixes faults only.
- **Daily, weekly and release pages are made by fixed templates.** No model. They are most of what we publish.
- **Story and news pages are written** by an AI session or a person, into the same cards.

![The daily template](0014-press-templates.jpg)

## The templates

| Template | When | Comes from | Who writes | Bands |
| --- | --- | --- | --- | --- |
| `daily` | every day | Ranker, today | fixed | the leader large, four cards, five rows; then VOTO's winners and launches |
| `weekly` | Monday | Ranker, seven days | fixed | five cards, five rows with bars, where the stars went by topic |
| `release` | a release | the changelog | fixed | cover with the version, one numbered card per change |
| `story` | when picked | the repo and its sources | written | cover, what it is, try it, what it does not do |
| `news` | when it happens | the integration or event | written | cover, before and now side by side, what to do |

**Categories** are not new templates. `weekly` runs once more for each Ranker topic (AI agents, AI models, for programmers, web and design, apps, games, security, learning) with that topic's repos, as `flisk.si/blog/topics/<topic>/`. A monthly issue is `weekly` over thirty days.

## Lists that fill the blog (2026-12-31)

The owner found the blog almost empty. Four trend pages (today, week, month, year) are written again every day, and a shelf for every topic and subtopic with five or more recommended repos every Monday, ranked by stars with the week's risers on top. The front shows all of them. Every page has a drawing, made by [`press/art.mjs`](../../press/art.mjs).

## Rules for every template

1. The cover is also the `og:image`, drawn from the same data at 1200×630. Not built yet: the pages share the site's picture.
2. Works at 390 px wide, in one column. Text is real text, never a picture of text. No script is needed to read it.
3. Repos come only from what Ranker marks `recommended`, without face swap, deepfake and autonomous hacking tools.
4. Other people's descriptions are escaped, cut at a word, and said to be theirs.
5. The foot says where the numbers are from and whether AI wrote it.
6. A template with too little data makes no page: fewer than five repos, or an empty changelog.
7. **A dated list page is indexed only if it is new enough.** A trend page or a shelf keeps one address and is updated in place, so it stays indexed. A `daily` needs four of its ten repos to differ from the day before, a topic page five from the week before. Otherwise it is published with `noindex`. A list that barely changes is the thin page Google counts as spam.

## Options

ICE as in ADR 0013. Drawn with the same day's data, at phone and computer width.

| Look | I | C | E | ICE | Why, or why not |
| --- | --- | --- | --- | --- | --- |
| **Dark product** | 8 | 8 | 8 | 512 | Chosen by the owner |
| Paper magazine | 7 | 7 | 8 | 392 | The writer's pick; the owner chose otherwise |
| Picture gallery | 7 | 5 | 6 | 210 | Weak without real pictures; GitHub's previews repeat the text |
| Colour bands (first build) | 4 | 3 | 9 | 108 | Rejected by the owner as dated |

## Consequences

- One stylesheet serves every template, so a change shows everywhere at once.
- Owner pictures load from GitHub ([privacy](../../privacy.md)). Fonts are Geist, served by this site.
