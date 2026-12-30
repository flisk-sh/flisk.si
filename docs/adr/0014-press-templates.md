# ADR-0014: Five templates for Flisk Press, three of them without AI

- Status: Accepted (2026-12-30). `daily`, `weekly` and the topic pages are built in [`press/build.mjs`](../../press/build.mjs); what counts as good is [`press/TASTE.md`](../../press/TASTE.md).
- Builds on [ADR 0013](0013-flisk-press-publishes-stories-by-itself.md).

## In short

- A page is a **long grid**: full-width colour bands and big tiles, read by scrolling, as in the [Voto guide](https://voto.flisk.si/guide). Here the picture is the data, so every issue looks different without anyone drawing it.
- **Daily, weekly and release pages are made by fixed templates.** No model. They are most of what we publish.
- **Story and news pages are written** by an AI session or a person, into the same bands.

![The five templates](0014-press-templates.jpg)

The daily, weekly and release samples use real numbers of 2026-12-30. The story and news samples hold marked sample words; the Sentry news is made up. To draw them again: `cd docs/adr/0014 && node render.mjs`, then open `out/`.

## The templates

| Template | When | Comes from | Who writes | Bands |
| --- | --- | --- | --- | --- |
| `daily` | every day | Ranker, today | fixed | cover with the leader, a grid of ten where number one is four times the size |
| `weekly` | Monday | Ranker, seven days | fixed | cover, ten rows with bars, where the stars went by topic, what rose only over the week |
| `release` | a release | the changelog | fixed | cover with the version, one numbered band per change |
| `story` | when picked | the repo and its sources | written | cover, what it is, try it, what it does not do |
| `news` | when it happens | the integration or event | written | cover, before and now side by side, what to do |

**Categories** are not new templates. `weekly` runs once more for each Ranker topic (AI agents, AI models, for programmers, web and design, apps, games, security, learning) with that topic's repos, as `flisk.si/blog/topics/<topic>/`. A monthly issue is `weekly` over thirty days.

## Rules for every template

1. The cover is also the `og:image`, drawn from the same data at 1200×630. Not built yet: the pages share the site's picture.
2. Works at 390 px wide, in one column. Text is real text, never a picture of text. No script is needed to read it.
3. Repos come only from what Ranker marks `recommended`, without face swap, deepfake and autonomous hacking tools.
4. Other people's descriptions are escaped, cut at a word, and said to be theirs.
5. The foot says where the numbers are from and whether AI wrote it.
6. A template with too little data makes no page: fewer than five repos, or an empty changelog.
7. **A list page is indexed only if it is new enough.** A `daily` needs four of its ten repos to differ from the day before, a topic page five from the week before. Otherwise it is published with `noindex`. A list that barely changes is the thin page Google counts as spam.

## Options

ICE as in ADR 0013.

| Look | I | C | E | ICE | Why, or why not |
| --- | --- | --- | --- | --- | --- |
| **Long grid of colour bands, drawn from data** | 8 | 7 | 7 | 392 | Chosen. Stands out, needs no artist, one stylesheet |
| Plain article column | 5 | 8 | 9 | 360 | Fast to build, looks like every blog |
| Illustrated scenes like Voto's | 8 | 5 | 2 | 80 | Each scene is drawn by hand, so it cannot run every day |

## Consequences

- One stylesheet serves five templates, so a change shows everywhere at once.
- The sample renderer is a sketch for the look. The build renders the same bands inside the site's layout, with the header.
