# Product updates

One file is one update on [updates.flisk.si](https://updates.flisk.si), sent as a browser notification to everyone who turned them on ([ADR 0008](../docs/adr/0010-product-updates-as-browser-notifications.md)).

Name it `YYYY-MM-DD-words.md`, with the day it is meant to go out:

```
---
title: Short links: your app at name.flisk.sh
text: Deployed with Flisk Ship? Ask for a short name. It works once we approve it.
link: https://ship.flisk.si
---
```

- `title` has at most 50 characters, `text` at most 120, `link` is on flisk.si or flisk.sh.
- Only major releases, fixes people would notice, and changes people must act on. At most one a week.
- **The merge sends it, and a sent notification cannot be taken back.** So a pull request that adds a file here is a draft, with `Waits for: the owner, to send this update` in its description.
- A file dated in the future waits and goes out on that day. A file dated more than 7 days before the merge is listed on the page and not sent.
