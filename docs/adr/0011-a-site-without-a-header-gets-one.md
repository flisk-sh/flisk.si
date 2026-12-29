# ADR-0011: A site without a header of its own gets one

- Status: Accepted, 2026-12-29
- Builds on [ADR 0003](0003-every-site-shows-its-own-card-in-the-bar.md)

## Context

The shared bar lists every Flisk product. Most sites have a second row under it with their own name and links, and that row is what a visitor reads as the header. Ten sites had the bar only: Analytics, Badges, Flisk Browser, Flisk Control, Flisk Login, Founder, Pages, Product updates, Traces and Videos. Login and Product updates got a header in their own pages while this was made, so the list has the other eight. Thirteen had no footer with the legal links. The owner asked for a real header everywhere, and for the fix to happen by itself.

## Decision

1. `assets/head.js` draws the row: the site's name on the left, two to five links on the right, in the colour of the page.
2. `bar.heads` in `_data/catalog.yml` lists the sites that get it, with their links. `assets/bar.js` loads the script there and nowhere else.
3. It stays away from a page with a header or side menu of its own, and leaves when one appears later.
4. `bar.foots` lists the sites that get `assets/footer.js` the same way. A cabinet with the side menu does not.
5. GEL's Site watch reports a front page without the row or without a footer (flisk-sh/gel ADR 0124). The repair is a line in one of these lists.

## Considered options

- **A header in each repository.** Rejected: ten pull requests that drift apart, and the next site would lack it again. A site can still draw its own.
- **Put the row on every page that seems to lack it.** Rejected: a wrong guess gives a site two headers.

## Consequences

- One merge here changes the live sites at once.
- The labels are English on every page.
