# ADR-0017: A phone sees the apps on the first screen

- Status: Accepted
- Date: 2027-01-01
- Changes the layout of [ADR-0001](0001-first-page.md) on phones

## Context

Traces, 7 days to 2026-12-31: flisk.si had a 100% bounce rate (16 visits) and no clicks at all on phones. At 390 by 664, the first screen held the headline, the Ask box and three examples in three rows. The first app started below it. The header also squeezed the name under the Trending link.

## Decision

On phones the examples are one row that scrolls sideways, and the space above the apps is smaller, so the first four apps are on the first screen. The header keeps every link and the whole name. Below 375 pixels the picture stands for the name.

## Consequences

- The owner chose to change the page now, before the 14-day read of the 2026-12-27 change ([analytics ADR-0021](https://github.com/flisk-sh/analytics/tree/main/docs/adr)). That read no longer says anything about flisk.si on phones.
- The sample is small. A change of a few points cannot be told from chance.
- Screens shorter than 640 pixels still show the apps only after a scroll.
