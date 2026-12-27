# ADR-0007: A press on Ask AI or Search is counted

- Status: Accepted
- Date: 2026-12-27
- From [Analytics ADR 0021](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0021-five-points-less-bounce-on-ten-sites.md), whose scores the owner approved

## Context

The first page exists to send people on: to Chat, Search, Maps and the other sites. A visit that does so in one step counts as a bounce, so 94% of 126 visits in the 30 days to December 27, 2026, 14:20 UTC, say little. Analytics now also shows quiet visits: one page, no link to another site opened and no event.

The app tiles are links, so a press on them is recorded. The box "What do you need?" is a form, and a form leaves no trace. The main thing to do on the page was the one thing we could not see.

## Decision

The two buttons carry the names `ask_ai` and `ask_search` in `data-flisk-event`. The script that already runs on the page sends the name, once per page view. Enter counts too, because the browser presses the first button. What somebody typed is never sent.

## Consequences

- **This changes what we see, not what people do.** The bounce rate stays the same. The share of quiet visits can go down because of the counting, so the first two weeks with these names are the starting point for this site.
- Nothing is sent with Do Not Track or Global Privacy Control, as with every named click.
- This site is judged by its quiet visits next to the bounce rate.
