# ADR-0010: Product updates arrive as a browser notification

- Status: Accepted (2026-12-28). The owner chose browser notifications on 2026-12-27 and said to build it on 2026-12-28. Proposed as 0008 in flisk.si pull request 249; the number had been taken.

## In short

- A person turns on "Product updates" once, on `updates.flisk.si`. After that the browser itself shows a notification when we publish an update, also when no Flisk page is open.
- We publish only major releases and fixes people would notice, at most one a week.
- The owner's merge is what sends. No agent sends by itself.
- The first update is about short links.

## Context

We have no way to tell people that something new works. The bar marks a new site "New" for 14 days, inside its menus. A new feature inside a site is announced nowhere, and we keep no email addresses to write to.

Browsers have this built in: [Web Push](https://developer.mozilla.org/en-US/docs/Web/API/Push_API). The site asks, the person allows it next to the address bar, and the browser shows the message as a system notification. It is not server-sent events: those reach only a page that is open. Web Push goes through the browser maker's push service to a small script (a service worker) that stays registered.

## Decision

1. **One channel, one address.** A browser ties the permission to one host. Asking on every Flisk site would mean one question per site and the same news several times. So the channel lives on `updates.flisk.si`, and the bar links to it as "Product updates".
2. **We never ask on page load.** The browser's question appears only after a press on "Notify me" on `updates.flisk.si`. A question nobody expects gets refused, and a refusal cannot be asked again.
3. **The page works without notifications.** `updates.flisk.si` lists all updates, newest first, for those who do not turn them on.
4. **One file is one update.** `updates/2027-01-04-short-links.md` in this repository holds a title (at most 50 characters), a text (at most 120) and a link. A pull request with such a file is a draft that waits for the owner, because a sent notification cannot be taken back.
5. **A small Worker with one Durable Object sends.** It signs with our own key ([VAPID](https://www.rfc-editor.org/rfc/rfc8292)) and encrypts the text ([RFC 8291](https://www.rfc-editor.org/rfc/rfc8291)). No outside notification service sees our visitors.
6. **It sends in small batches.** A free Worker may make [50 requests to outside services per run](https://developers.cloudflare.com/changelog/2026-02-11-subrequests-limit), so the Durable Object's alarm sends at most 40 a minute, which is 2,400 an hour. A batch is booked before it is sent, so nobody gets one twice. An address that answers 404 or 410 is deleted.
7. **We keep as little as possible.** The push address the browser gives us, its two keys and the date. No account, no name, no email. "Turn off" on the page deletes the row. The privacy page says this before the first person can subscribe.
8. **Turning it on sends one notification to that browser**, so the person sees that it works. An address the push service does not take then is not kept.

## What goes out

| Yes | No |
| --- | --- |
| A new product or a major feature | Small changes and redesigns |
| A fix for something that was broken for people | Internal fixes |
| A change people must act on | Offers, reminders, "come back" messages |

## First update: short links

> **Short links: your app at name.flisk.sh**
> Deployed with Flisk Ship? Ask for a short name. It works once we approve it.

It links to `https://ship.flisk.si`. How it works, from Ship's ADRs [0018](https://github.com/flisk-sh/ship/blob/main/docs/adr/0018-short-and-long-addresses.md) and [0022](https://github.com/flisk-sh/ship/blob/main/docs/adr/0022-short-names-need-approval.md):

- The address is `<name>.flisk.sh`, not `.flisk.si`. The long address `<repo>-<owner>.app.flisk.si` keeps working.
- The owner of a project asks on its Links screen. An approver (today only `odykyi`) approves or refuses.
- One short name per project, 5 per person, 3 requests waiting. A request nobody decides ends after 30 days.

Checked on 2026-12-27: a made-up name on `flisk.sh` reaches Ship, and the approval page shows no request waiting and no name in use. So nobody has been through the whole path on the live site. **Before this update goes out, one real name is asked for, approved and opened.**

## Options

Impact, Confidence and Ease, 1 to 10 each, multiplied (ICE). The scores are estimates.

| Option | I | C | E | ICE | Why, or why not |
| --- | --- | --- | --- | --- | --- |
| A list in the bar with an unread dot | 6 | 8 | 9 | 432 | Simpler and interrupts nobody, but is not a notification. The owner chose notifications. It can be added later from the same files |
| **Web Push on `updates.flisk.si`** | 7 | 7 | 6 | 294 | Chosen. Built into browsers, reaches people who left, one permission for all of Flisk |
| A service such as OneSignal | 6 | 6 | 8 | 288 | Less to build, but our visitors' data goes to another company |
| Notifications only while a page is open | 3 | 8 | 8 | 192 | No server, but reaches only people already on the site |
| Web Push on every site | 6 | 5 | 4 | 120 | One question per site, and the same news several times for one person |
| Email | 5 | 3 | 2 | 30 | We have no addresses |

## Consequences

- It starts with no subscribers. The first updates reach almost nobody by notification; the list on the page is what people see.
- On iPhone and iPad it works only after the person [adds the page to the Home Screen](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers). The page says so there.
- Somebody who opens the updates page must press twice: our button, then the browser's question.
- The Worker makes its signing key itself on first use and keeps it in the Durable Object, so no person or workflow ever holds it. If it is lost, everybody has to subscribe again.
- A Durable Object, not D1 and a cron trigger as first written: the deploy token keeps its permissions (D1 Write would reach every database of the account) and no cron trigger is used up. The rows count against the account's shared daily limit; a subscriber costs one row.
- The page and the notifications are in English.
- A program can read the updates at `/v1/updates`. Turning notifications on needs a press in a browser, so it has no call and no MCP server.
- The push address counts as personal data.

## Work, in order

1. `updates.flisk.si`: the list, the button, the service worker, the Worker and its table, the privacy text. Built with this record.
2. The "Product updates" link in the bar and the footer, in the next pull request: the live check wants the address to answer first.
3. Try one short name from start to end.
4. The first update.

## Measured by

Subscribers, and visits to the linked page after each update. Looked at 30 days after the first one.
