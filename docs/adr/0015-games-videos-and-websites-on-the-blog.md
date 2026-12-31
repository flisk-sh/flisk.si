# ADR-0015: A page a day for games, videos and websites

- Status: Accepted (2026-12-31). The owner: add the trending things to the articles, "whenever I open every new day games and videos, I always see something new".

## In short

- The daily run of Flisk Press makes three more pages: `blog/games-<date>`, `blog/videos-<date>` and `blog/websites-<date>`.
- They come from [Flisk Ranker's scanner](https://github.com/flisk-sh/awesome-github-repos/blob/main/docs/adr/0014-trending-games-and-videos.md), by a fixed template, without AI. The blog front shows the newest three.

## Rules

- A card shows the picture from where the thing lives, and its maker's own words. Only `https` addresses, and the same words left out as for repos.
- A day with fewer than 4 things the last page did not have is kept out of search. A scan that does not arrive makes no page, and the rest of the day goes out.
- The limit of 3 pages a day in [ADR 0013](0013-flisk-press-publishes-stories-by-itself.md) is for written stories about one repo. These are lists from numbers, like the daily page of [ADR 0014](0014-press-templates.md).

## Consequences

- About 1,100 more pages a year. The stop rule of ADR 0013 watches whether they are read.
- A reader's browser loads pictures from other servers ([privacy](../../privacy.md)).
