# ADR-0004: The bar is short and leads to Platform

- Status: Superseded by [0005](0005-the-full-bar-comes-back.md), 2026-12-25
- Date: 2026-12-25
- Follows [flisk-sh/platform ADR 0017](https://github.com/flisk-sh/platform/blob/main/docs/adr/0017-one-menu-the-screens-move-in-the-services-stay.md). Changes [0003](0003-every-site-shows-its-own-card-in-the-bar.md): the sibling products leave the bar, the card stays

## Context

The bar had 41 links in 12 groups, a search box, pinned tools and a product map. Each link opened another website with another menu. The owner found it heavy, and said that it only throws you from one site to another.

## Decision

1. **The bar has three parts:** the site's own card, "All services", and "Open in Platform". The free key pill, Discord, the sponsor button and the profile icon stay as they were.
2. **"All services" is six jobs**, from `bar.jobs`: Chat, Deploy, AI and keys, Visitors, Checks, Computers. Below them is one link to every product.
3. **A job opens its screen in Platform when there is one.** `platform:` on the catalog item names it. Until then the job opens the product's own site. The field is added only after the screen is live.
4. **The full list stays** on [flisk.si/everything](https://flisk.si/everything/) and in the shared footer, from the same `bar.menus`.
5. The search, pins, recent tools and the map leave the bar, and with them the cookies `flisk_pins`, `flisk_recent` and `flisk_map`. `assets/bar-map.js` stays, because Learn shows the map.
6. The flagship pill with its example questions leaves too. Chat is the first job, and the home page has the examples.

## Considered options

- **Fewer links, same menus.** Rejected: it is still a list of websites.
- **Keep the search in the menu.** Rejected: six lines need none, and flisk.si has one.
- **Show the short bar in Platform too.** Rejected: its own menu does that work, and two menus on one page was the complaint.

## Consequences

- One script goes from about 68 KB to 45 KB before compression.
- Maps, Games and the other products without a job are one step further away. Fewer people will find them from another product's page.
- Chat loses the highlighted pill that every site showed. Its visits from the bar (`utm_medium=bar`) will likely fall.
