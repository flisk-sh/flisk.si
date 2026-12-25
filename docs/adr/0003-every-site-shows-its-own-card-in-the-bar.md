# ADR-0003: Every site shows its own card in the bar

- Status: Accepted. Its menus are replaced by [0004](0004-the-bar-is-short-and-leads-to-platform.md); the card stays
- Date: 2026-12-24
- Builds on [flisk-sh/gel ADR 0030](https://github.com/flisk-sh/gel/blob/main/docs/adr/0030-every-flisk-page-carries-the-shared-header.md), which makes every page load the bar

## Context

The shared bar had two looks. A site whose script tag has `data-product` (Chat, Learn, Grow, Founder, flisk.sh) showed its own card: icon, name, "from Flisk". A site with the bare tag showed a thinner bar with "All products" in the middle and nothing that says where you are.

On 2026-12-24 sixteen live addresses had the second look: platform, business, account, login, connectors, ship, build, badges, the five small checkers, and flisk-sh.github.io with its comparer and create-flisk pages. ADR 0030 added the bar to many pages with the bare tag, so the difference grew. The owner asked for one header everywhere.

## Decision

1. **The bar finds the site's card by itself.** When the tag names no product, `assets/bar.js` looks up the page's address in `_data/catalog.yml` and uses that item's name, icon and sentence. The longest matching path wins, because flisk-sh.github.io holds several sites.
2. **Sites that are in no public list go in `bar.sites`** in the same file (account, login, connectors, badges, flisk-sh.github.io). They get a card, and do not appear in the menus.
3. **`data-product` still wins.** Sites that set it keep their own name, accent and text.
4. **The live test requires the card** on every site it opens, and now opens four sites that use the bare tag.

## Considered options

- **Add `data-product` to each site's tag.** Rejected: about a dozen pull requests for the same facts the catalog already holds, and the next site with a bare tag would look wrong again.
- **Make the GEL guard demand `data-product`.** Rejected: it copies the name and text into every repo, where they drift from the catalog.
- **Guess the name from the page title.** Rejected: titles are sentences, and there is no icon.

## Consequences

- On those sites the bar grows from 41px to 65px, the same as everywhere else.
- A new site needs a catalog item or a `bar.sites` entry. Until it has one, it shows the old look; a preview or localhost address does too.
- A card taken from the catalog uses the Flisk green. A site that wants its own accent sets `data-product` and `data-accent`.
