# ADR-0005: The full bar comes back

- Status: Accepted by the owner, 2026-12-25
- Date: 2026-12-25
- Replaces [0004](0004-the-bar-is-short-and-leads-to-platform.md). [0003](0003-every-site-shows-its-own-card-in-the-bar.md) is in force again in full

## Context

0004 made the shared bar short: six jobs and "Open in Platform". The owner had complained that moving between services was heavy, and approved a mock of one menu inside Platform. When the short bar was live on every site, the owner saw that the old header was gone and wanted it.

## Decision

1. The bar is again what it was before 0004: the flagship pill with its examples, the menus, the search, pinned and recent tools, and the product map.
2. Platform shows this bar too, above its own menu. The menu about one chosen app inside Platform stays: it solves the complaint without taking the header away.
3. The Ukrainian words that came with the short bar stay, now for the full one.

## Consequences

- `bar.jobs` and `platform:` leave the catalog. Links in the bar open each product's own site again.
- A change to how the header looks on every site needs a picture of the real header before and after, shown to the owner first.
