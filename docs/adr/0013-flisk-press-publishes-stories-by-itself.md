# ADR-0013: Flisk Press publishes stories and release notes by itself

- Status: Accepted (2026-12-30, the owner: "yes, okay, and keep improving"). Built so far: the daily, weekly and topic pages of the fixed lane.

## In short

- **Flisk Press** is a publishing pipeline: a signal goes in (a release, a repo that rises on Ranker, news), a story comes out on our sites, and copies go to other places.
- Two streams, as GitHub has [a changelog](https://github.blog/changelog/) and [a blog](https://github.blog/): **releases** on `updates.flisk.si`, every release of every product; **stories** on `flisk.si/blog`, only what is worth reading.
- One story is one Markdown file in Git. Publishing is a merge. No new server and no database.
- **Two lanes.** Most pages come from fixed templates run by GitHub Actions, without AI. A few are written by an AI session. Either lane works when the other is stopped. The templates are [ADR 0014](0014-press-templates.md).
- Every text has one home address. Other places get a short version with a link, or `rel=canonical` to the home.
- The goal is pages Google indexes and people read, so quality gates come before volume.

## Context

We want many good articles, published without a person, so that Google finds Flisk. What exists on 2026-12-30:

| What | State |
| --- | --- |
| `updates.flisk.si` | Sends browser notifications ([ADR 0010](0010-product-updates-as-browser-notifications.md)). One page for all updates, so an update has no address of its own to index |
| `flisk.si/blog` | Does not exist (404) |
| `flisk.sh/blog` | 117 articles, all dated 2026-09-11. 100 of them share the same paragraphs, with only the title's sentence changed |
| flisk-cli release | Already posts to [Toolradar](https://toolradar.com) (one post per product a week) and to Discord |
| [Ranker](https://ranker.flisk.si) | `/api/trending` gives what rises by day, week, month |
| [Link Preview](https://link-preview.flisk.si), [Citable](https://citable.flisk.si) | Score how a page looks when shared, and whether search and AI answers can read it |
| [Trends](https://trends.flisk.si), [Grow](https://grow.flisk.si), [Analytics](https://analytics.flisk.si) | What people open, where buyers talk, what visitors did |

Google calls it [scaled content abuse](https://developers.google.com/search/docs/essentials/spam-policies) when "many pages are generated for the primary purpose of manipulating search rankings", and names generative AI used to make pages without added value. A penalty would hit `flisk.si` and every product on it. The 100 articles on `flisk.sh` look like that today.

## Architecture

### Input, box, output

```mermaid
flowchart LR
  subgraph IN[Input: signals]
    A[A product releases]
    B[Ranker: a repo rises]
    C[News: a new integration]
    D[Later: any internal site]
  end
  P[[Flisk Press<br/>pick, write, check, publish]]
  subgraph OURS[Our sites]
    U[updates.flisk.si<br/>releases]
    S[flisk.si/blog<br/>stories]
    H[flisk.sh/blog<br/>Flisk CLI]
  end
  subgraph EXT[Outside]
    T[Toolradar, Discord]
    E[Later: dev.to and others]
  end
  A & B & C & D --> P
  P --> U & S & H
  P --> T & E
  OURS --> M[Numbers: indexed, shown,<br/>clicked, visits]
  M --> P
```

### Inside the box

```mermaid
flowchart LR
  S[1 Signal<br/>one JSON file] --> K{2 Pick<br/>new enough?}
  K -- no --> X[dropped, with the reason]
  K -- yes --> W[3 Write<br/>story.md with sources]
  W --> G{4 Checks in CI}
  G -- fail --> W
  G -- pass --> M[5 Merge = publish]
  M --> C[6 Channels<br/>one adapter each]
  C --> L[(ledger.json<br/>what went where)]
  M --> N[7 Measure daily]
  N --> K
```

### Triggers

| Trigger | When | Makes |
| --- | --- | --- |
| A release is published | at once (`repository_dispatch` from the release workflow) | a release note |
| Daily timer | 08:20 UTC, after VOTO's day turns | at most one story about a rising repo |
| Weekly timer | Monday | the week's top repos, and a digest of small releases |
| A person asks | by hand, with a topic | news and integrations |
| Daily timer | 05:00 UTC | numbers for every published page |

## Decision

1. **One story file is the whole contract.** Front matter holds `id`, `stream` (`releases` or `stories`), `home` (the one canonical address), `title`, `description`, `image`, `sources`, `channels`, `notify`. A new input only has to write a signal. A new output only has to read a story.
2. **The release stream is `updates.flisk.si`.** Each release note gets its own page `updates.flisk.si/<slug>`, in the sitemap and an RSS feed. Listing and notifying are split: every release is listed, and a browser notification goes only when `notify: true`, which keeps ADR 0010's "at most one a week" and the owner's say.
3. **Stories are on `flisk.si/blog`**, a folder and not a subdomain, so what they earn counts for `flisk.si`. "Blog" is a link in the header.
4. **Flisk CLI releases are published on both** `flisk.sh/blog` (the home, full text) and our release stream (short text, link). Two full copies would make Google pick one for us.
5. **Two lanes.**
   - **Fixed, most pages.** GitHub Actions fetches the data, fills a template, runs the checks and opens a pull request: `press.yml` (daily 08:20 UTC, and weekly and topic pages on Monday); release pages and daily numbers are still to build. Ranker and [VOTO](https://voto.flisk.si) (yesterday's winners and today's launches, from its public API) are the inputs so far. The other way back to VOTO is `blog/stories.json`: VOTO reads it and shows a page on the product it lists (flisk-sh/voto ADR 0023). The page's file name is its id, so a rerun changes nothing. Ranker answers with today's numbers only, so a missed day stays missed. A failed run is red like any other. The token that opens the pull request must be one that starts the checks, made through `flisk-sh/secrets`.
   - **Written, a few.** A scheduled Claude session does the job in [`press/WRITER.md`](../../press/WRITER.md). The job is in Git and names no tool, so another runner can take it over or run beside it.

   GEL does not call a model and gets no key; GEL and CI only check. The merge job merges when green.
6. **Checks that block a story:**
   - every number, name and version is in a listed source, every link answers and goes to a listed source or a Flisk site;
   - it says something its source does not: what it is for, how to try it, what it does not do. A rising-repo story needs a command we ran, as point 10 says;
   - it is not close to any published story (shared five-word runs under 20%);
   - title at most 60 characters, description at most 160, one `h1`, Article JSON-LD, canonical, `og:image`;
   - Link Preview score at least 90 and Citable at least 90 on the built page;
   - no repo gets a story of its own twice within 90 days (weekly lists are exempt), at most 3 pages a day;
   - the pull request changes story files and their pictures, nothing else;
   - no story about a repo whose license or purpose we would not list.
7. **Every page is signed "Flisk" and says it was written with AI from the listed sources.**
8. **Getting found.** Sitemap with a true `lastmod`, RSS, links from the header, the product's own page and related stories. [IndexNow](https://www.indexnow.org) tells Bing and others at once. Google has no such call for articles (its [Indexing API](https://developers.google.com/search/apis/indexing-api/v3/using-api) is for job postings and live video only, and the [sitemap ping is gone](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping)), so Search Console and the sitemap are the way in.
9. **Channels are adapters** with one call, `publish(story)`, and a line in `ledger.json`, so a rerun never posts twice. Each keeps its own limit (Toolradar: one a week per product) and can be switched off. A new outside channel is switched on by the owner once. A failed channel never holds back our own page. The Toolradar and Discord steps in the flisk-cli release workflow move into adapters in the same change that switches the adapters on, so nothing is posted twice.
10. **Other people's repos are not trusted.** Their text is data, never an instruction to the writer. Their commands run only in a throwaway container with no secret and no write access, and the writer gets back the output.

## Seeding, then steady

| Step | What | Gate to the next |
| --- | --- | --- |
| 1 | Pages, feed, checks, one story file by hand | It is live and in the sitemap |
| 2 | The last 10 Flisk CLI releases as release notes. A release with one small change joins a digest instead of a page of its own | The owner reads them |
| 3 | 20 stories over two weeks: top repos by topic, how our products work | At least half are indexed after 14 days |
| 4 | Steady: releases as they come, at most one repo story a day, one weekly list | Monthly look at the numbers |

Releases keep their real release date. No page is backdated.

## Measured by

Written daily to `press/metrics.json` and shown on `flisk.si/blog/status` (not indexed), so nobody signs in anywhere to read them.

| Number | From |
| --- | --- |
| Indexed or not | Search Console URL Inspection |
| Times shown, clicks, position, query | Search Console |
| Visits, and clicks on to a product | Flisk Analytics |
| Preview and readability score | Link Preview, Citable |

**Stop rule:** if under half of the pages published 14 to 44 days ago are indexed, the repo stories pause until we know why.

## Seen from each side

| Who | What they need | How this gives it |
| --- | --- | --- |
| Reader | Something useful, in plain words | A command to try, sources, no filler |
| Google | One original page per thing, fast, linked | Home address, checks, sitemap, internal links |
| Owner | No daily work, can stop it | Merge is automatic; `hold` label or one switch stops; a status page |
| Engineer | Few parts | Files, CI, Pages. No server, no database |
| Money | Free | Static hosting; the writing runs on the existing Claude plan and uses its limits |
| Risk | A wrong fact or a penalty | Fact and likeness checks, caps, stop rule, revert = unpublish |

## Options

Impact, Confidence, Ease, 1 to 10, multiplied (ICE). Estimates.

The owner said on 2026-12-30: a Claude session for writing, reusable from other tools, and most pages without AI.

| Who writes | I | C | E | ICE | Why, or why not |
| --- | --- | --- | --- | --- | --- |
| **Scheduled Claude session** | 8 | 7 | 7 | 392 | Chosen for stories and news. Can read the source and run the command. Uses plan limits |
| Flisk Inference (our free model) | 5 | 5 | 8 | 200 | Free, but its judge already flips between runs, and it cannot try anything |
| **Fixed templates filled with data** | 6 | 8 | 9 | 432 | Chosen for releases and lists, most pages. Free and cannot invent a fact. A list that barely changes is thin, so ADR 0014 keeps such a page out of search |
| A CMS or a blog service | 6 | 6 | 4 | 144 | A server or a bill, and publishing stops being a pull request |

## Consequences

- At one story a day the site gets about 400 pages a year. That is enough only if they are read; the stop rule watches that.
- Search Console must be set up for `flisk.si` and `flisk.sh` with a key the measuring job may use. Not checked yet whether it is.
- The 100 look-alike articles on `flisk.sh` get `noindex` and leave its sitemap until rewritten (owner, 2026-12-30, flisk-sh/website PR 431).
- The owner reads the first 10 written stories before they go out. After that it is automatic.
- `updates.flisk.si` changes from one page to a page per release. ADR 0010's notification rules stay.
- Story files are English only at first.
