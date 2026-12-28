# updates.flisk.si

"Product updates": releases and fixes as browser notifications. Why and how: [ADR 0008](../../docs/adr/0008-product-updates-as-browser-notifications.md).

## Publish an update

Add `_updates/YYYY-MM-DD-short-name.md` and open a draft pull request. **Merging it sends it**, within about 20 minutes, to everyone who turned notifications on. It cannot be taken back.

```yaml
---
title: "Short links: your app at name.flisk.sh"   # at most 50 characters
text: "Deployed with Flisk Ship? Ask for a short name. It works once we approve it."   # at most 120
url_to: https://ship.flisk.si                    # on flisk.si or flisk.sh
---
```

The date comes from the file name. Use the day you merge or an earlier one, because the site does not show a file dated in the future. A file dated more than 3 days back is listed on the page and not sent.

`node --test scripts/updates.test.mjs` checks every file.
