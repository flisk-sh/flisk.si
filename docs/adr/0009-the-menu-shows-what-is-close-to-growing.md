# ADR-0009: The menu shows the products that are close to growing

- Status: Accepted, 2026-12-28

## Context

Every Flisk site shows a few other products under "More from Flisk". Games, Websites and Ranker had readers and were not among them, so a reader of one Flisk site did not learn of them.

## Decision

Games, Websites and Ranker are in `bar.family.more`, after Search. The side menu shows the first five of that list as icons, so they are seen there.

## Consequences

- Maps, Studio and Ship leave the icon row. They stay in the list behind the search of the menu, and under "See everything".
- Look again when visits from the menu can be read: a product nobody opens from there gives up its place.
