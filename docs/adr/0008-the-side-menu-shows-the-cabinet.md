# ADR-0008: The side menu shows the cabinet, not only the sites of Flisk

- Status: Accepted
- Date: 2026-12-28
- The owner approved [the mock-up](https://claude.ai/artifact/2GL9NMGE2XFYo3whCmL3UJ) for every Flisk site

## Context

`assets/side.js` is the menu of the signed-in cabinets that are not made from the portal template. It was a list of Flisk sites. Most cabinets kept a column of their own, with the menu folded beside it, so a person saw two menus and neither looked like the mock-up.

## Decision

The menu looks like the one of a portal (portal-template ADR 0010): the name with the other parts of Flisk, search, the project, the screens with a short live answer, one card for what waits for the person, one row of pictures "More from Flisk", and the account.

- A cabinet hands over its own rows in `window.fliskMenu`. The fields are listed at the top of `assets/side.js`.
- The menu adds one row itself: Usage, which opens platform.flisk.si/usage (flisk-sh/.github ADR-0025). A cabinet with its own row called Usage keeps only that one.
- An answer is given only when the cabinet knows it. A row without one stays empty, and is never shown as zero or fine.
- While the menu stands beside the page, `<html>` has `data-flisk-side="column"`. A cabinet hides its own column with that rule. On a phone, and when the script does not load, its own column is still there.
- The account comes from `bar.js`, so Sign out in the menu is the same Log out as in the bar.

## Consequences

- A cabinet with a new page adds it to its rows, or the page is missing in the menu.
- A public page still never loads the script.
- A site that keeps its own column (Chat, with its list of chats) starts the menu folded.
