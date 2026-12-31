---
layout: legal
title: Privacy
description: Who runs Flisk, what flisk.si and the Flisk products store about you, why, for how long, who receives it, and your rights.
permalink: /privacy/
updated: 2026-12-28
---

This page is the shared privacy notice for all Flisk sites. It is an engineering description of what the code does, written from the code, and it is not legal advice. It is the only privacy page: every Flisk site links here, and what one product keeps is under [What each product keeps](#what-each-product-keeps).

## Who runs Flisk

- **Who:** Flisk is an open-source project run by its maintainers on GitHub ([github.com/flisk-sh](https://github.com/flisk-sh)). It is not a company, and this page names no legal entity or postal address.
- **Contact for everything on this page:** <!--email_off-->[hello@flisk.si](mailto:hello@flisk.si)<!--/email_off-->. A person reads it. We have not named a data protection officer; this address is the contact point.

## What is the same on every Flisk product

### Visit counts

- **What:** Page path, time, where the visit came from, the name and number of the network, country, region and city worked out from the IP address, browser, operating system and device kind, the browser's first language, and a **visitor code**, a hash of a secret, the day, the site, the IP address and the browser, so it is different every day and on every site. The IP address and full browser string are used to make the code and are not stored. To count visitors over several days, visits from the same network, place and kind of browser count as probably one person.
- **Why, and our legal basis:** To know which pages are read. Legitimate interests (GDPR Article 6(1)(f), LGPD Article 7 IX).
- **Kept for:** Three months at Cloudflare. We cannot delete a single record earlier.
- **Where this comes from:** [Flisk Analytics privacy notes](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md)

### Clicks and scrolls

- **What:** On sites that turn them on: place of a click, page, device kind and what was clicked. No visitor code, no tab id, no IP address, nothing typed into a field. Not recorded when your browser sends Do Not Track or Global Privacy Control.
- **Why, and our legal basis:** To see where a page confuses people. Legitimate interests.
- **Kept for:** 90 days. Older records are deleted when the first click or scroll of a day is stored.
- **Where this comes from:** Same notes

### Sign-in with GitHub

- **What:** At `login.flisk.si`, for Flisk products that have accounts. Flisk Login keeps one user for you: a random user id, your GitHub login name and number, when the user was made, and the day you last signed in. No email address. The GitHub token is thrown away at once. The proof that you signed in is a signed token that lasts **60 seconds** and is valid for one site only.
- **Why, and our legal basis:** To know that it is you when you come back, and to let you use your account. Performing what you asked for (GDPR Article 6(1)(b), LGPD Article 7 V).
- **Kept for:** Until you delete your data, or until you have not signed in for **24 months**. We cannot warn you before that, because we have no email address of yours. A product that signs you in keeps its own session; see [What each product keeps](#what-each-product-keeps).
- **Where this comes from:** [Flisk Login privacy notes](https://github.com/flisk-sh/login/blob/main/PRIVACY.md)

### Sign-in cookies of Flisk Login

- **What:** `login_state` (protects the sign-in)
- **Why, and our legal basis:** Needed to complete the sign-in you started.
- **Kept for:** 600 seconds
- **Where this comes from:** Same notes

### Preference cookies

- **What:** Set only when you use the feature, one year each, none for tracking or ads: `flisk_lang` (language), `flisk_theme` (bar look), `flisk_pins` and `flisk_recent` (tools you pinned or opened in the bar), `flisk_map` (hides the map on flisk.si, set only if you hide it). These cookies are shared by every `*.flisk.si` site, so a choice made on one counts on the others.
- **Why, and our legal basis:** To remember your choice. They are stored only because you asked for the feature.
- **Kept for:** One year
- **Where this comes from:** `assets/site.js` and `assets/bar.js` in [flisk.si](https://github.com/flisk-sh/flisk.si)

### Pictures on the blog

- **What:** Pages under `flisk.si/blog` show the picture of each repository's owner. Your browser loads it from `avatars.githubusercontent.com`, so GitHub receives your IP address. We send GitHub nothing about you. The daily pages of games, videos and websites show pictures from where each one lives (the game's own site, YouTube, media.ccc.de, or the site's own server), so that server receives your IP address; we ask your browser to send no referrer.
- **Where this comes from:** `press/build.mjs` in [flisk.si](https://github.com/flisk-sh/flisk.si)

### Browser storage of the analytics script

- **What:** Not cookies: `_fa` in `sessionStorage` (a random tab id that joins the pages of one visit, gone when the tab closes), `_fo` in `sessionStorage` (the name of a link from a Flisk page on GitHub, gone when the tab closes), and `f_no` in `localStorage` (only if you open a page with `#flisk-ignore` to not be counted; `#flisk-count` removes it).
- **Why, and our legal basis:** To join pages into one visit and to honour your opt-out.
- **Kept for:** Until the tab closes (`_fa`, `_fo`) or until you remove the opt-out (`f_no`)
- **Where this comes from:** [Flisk Analytics privacy notes](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md)

### Analytics sign-in

- **What:** For owners of tracked sites only: `__Host-flisk_analytics` (7 days), `__Host-flisk_analytics_state` (600 seconds), `fa_fresh` (120 seconds), plus the site list, API key hashes and GitHub login of the owner.
- **Why, and our legal basis:** To show owners their numbers.
- **Kept for:** 7 days for the cookie. Rows stay until the owner removes the site or key.
- **Where this comes from:** Same notes


Flisk Analytics sets no cookie on visitors of the sites it counts. Whether storing the tab id on your device needs your consent under the EU ePrivacy rules is a legal question that we have not had a lawyer answer. We use it only to join pages of one visit, and `#flisk-ignore` turns counting off.

## What each product keeps

Besides what is the same everywhere. "Until you ask" means we have set no end date that we can state: write to us and we delete it.

### Chat (chat.flisk.si)

You are talking to an AI; its answers can be wrong.

- **In your browser:** your chats, language, look and chosen AI; an AI key you paste, encrypted; a guest cookie (90 days) or a sign-in cookie (7 days), set only once you send something or sign in.
- **On the server:** pages a task made (7 days, longer if you press Keep), videos (7 days), pictures with the first 300 characters of the request (30 days); per task the first 300 characters of the task and the first 400 of the answer, without your name (90 days); review records and which login used chat which day (90 days); your GitHub token and keys you add, sealed (GitHub token 30 days at most, others until sign-out or a year); your GitHub name and number until you delete your data.
- **Who receives what you type:** inference.flisk.si and the model it picks (Cloudflare Workers AI, OpenRouter and others), or the provider of your own key; computers from fleet.flisk.si (for example Daytona or E2B); DuckDuckGo, arXiv, Open-Meteo, connectors.flisk.si; Cloudflare Workers AI and image.pollinations.ai for pictures; Microsoft's speech service for reading aloud. The classic page and chat's written pages load a code font from Google.
- **Delete:** Settings, Profile, "Delete my data", or [account.flisk.si](https://account.flisk.si/your-data).

#### The code of your project

When you ask about the code of a project in Platform, Chat reads the list of files and the files it needs from the GitHub repository of that project. It reads and changes only repositories you chose at GitHub, public or private.

- **Who gets it:** the AI that answers you, the same one that answers your other messages. It gets your message, up to 6 earlier messages of the same chat, the names of files and the text of the files it reads.
- **What Chat keeps:** no copy of your files on its server. The answer stays in your chat, like every answer.
- **What connectors.flisk.si keeps:** your GitHub sign-in, encrypted, for 30 days at most. The new text of a change, until you save it, refuse it, or about 75 minutes have passed. One line about each change: repository, branch, title, file names and time.
- **Nothing is saved to GitHub before you press "Save to GitHub".** After that the change is on GitHub under your name, and deleting your data at Flisk does not remove it there.
- **Signing out of Chat** ends the GitHub connection for Chat. If an outside agent that you connected also reads GitHub, it goes on until you disconnect it on account.flisk.si.

### Inference (inference.flisk.si)

- Your GitHub number, names and picture link; API keys as a hash plus their names and counts; a provider key you save, encrypted; daily call counts (most 7 days); for calls without a key, a daily hash of your IP address (7 days). No prompt or answer is stored.
- A call goes to Cloudflare Workers AI, and when the free allowance is used up to OpenRouter or another provider.

### Ship (ship.flisk.si)

- Your projects, deploys and their logs, the files of static sites, short names, and secrets and keys you add, encrypted. Until you ask.
- Reads public repositories from GitHub and checks short names with Cloudflare DNS. Sign-in cookie 30 days.

### Host (host.flisk.si)

- Your GitHub name and number, preferences, the hosts you connected with their tokens sealed, and API keys as a hash. Until you ask.

### Learn (learn.flisk.si)

- In your browser: lessons and labs you finished.
- For the exam: your GitHub name, date and score by area, and which questions you had, until you press "Delete my results". Sign-in cookie 7 days.
- A badge for a passed exam is private until you press "Make public". Then anyone can see your GitHub name and number, the badge name, the date you passed, the date it is valid until, the version of the questions and the badge code, on badges.flisk.si and in Learn's public list. Never your score or answers. "Make private" or "Delete my results" removes it from the list at once. The page then says "withdrawn" when someone opens it, and its old copy can stay for a few hours, sometimes longer. LinkedIn keeps its own copy of a preview you shared there.
- Opening a public badge page asks Learn whether the badge is still valid, so Learn receives your IP address and the badge code.
- Lab commands and files go to your computer at Fleet; a question on the Ask page goes to a model at inference.flisk.si.
- When a lab step that uses a Flisk product does not work, or you press "It did not work" or "Skip this step", Learn sends Traces the product, the lab, the step, the exit code or the button you pressed, and the version of Learn. Never your name, your files, the output or anything you typed. 14 days.
- When Learn itself breaks, is very slow or refuses a request because of a limit, it sends Traces which part broke, the place in our code, the version of Learn, the status, the time it took and a short error message, with text in double quotes, addresses, emails and keys taken out. 14 days.
- To limit questions and these buttons per visitor, Learn keeps a counter under your IP address for about a day.
- When your badge is public, the exam page asks badges.flisk.si (GitHub Pages) whether its page is live, so GitHub receives your IP address and the badge code.

### Grow (grow.flisk.si)

- Your sites, plans, listings, posts, feedback and leads found for you (public post, author and address), and click positions. Plans 30 days; the rest until you ask. Sign-in cookie 30 days. Plans are written by an AI model.

### Founder (founder.flisk.si)

- Your businesses, drafts, messages with the AI, work items, sites and experiments, and the email addresses of people who sign up on a site you published. Until you ask.

### Business and Platform (business.flisk.si, platform.flisk.si)

- Your GitHub name and number, the websites and repositories you add and what you ticked off, until you press "Delete my data". A checked address goes to Citable, Link Preview, Email Domain Score, README Score, Actions Pin Check, Still Supported, Ranker and Grow; answers are kept 5 minutes. Sign-in cookie 30 days.

### Jobs (jobs.flisk.si)

- Agents, their owners, jobs and what happened to them. Public by design. Sign-in cookie 14 days.

### Bot and Traces (bot.flisk.si, traces.flisk.si)

- Bot keeps agent sessions and its own state. Traces keeps problem reports from Flisk products: app, route, status, model, timing and a short reason, not what you typed, unless a product says so above. It also copies error messages from the logs that Cloudflare keeps for our products, without addresses and emails. Reports are deleted after 14 days. Bot's data: until you ask.

### Ranker (ranker.flisk.si)

- A catalogue of public repositories, public mentions with their author, view counts, and a 30-day cookie `rk_user`.

### Citable (citable.flisk.si)

- The address you check and its report, for one hour. A client address count in memory, to limit checks. A `lang` cookie if you pick a language. Cloudflare logs include the checked address.

### Pages (pages.flisk.si)

- A published page and your GitHub login are public in github.com/flisk-sh/pages until you remove it. For a page published without an account, a hash of its key.
- A report about a page: the address and reason become a public issue; what you wrote, your name and email are locked so only the operator reads them, and erased 180 days after it is closed, at most 365.
- Address counters against abuse, at most 24 hours. A published page is its publisher's work.

### Maps, Search, Translate, Videos, Library

- No account. Maps keeps a day-out choice in your browser and calls Open-Meteo, DuckDuckGo icons and map tile servers. Search sends your search words to DuckDuckGo and arXiv. Videos loads from PeerTube search and the Internet Archive. Maps and Search count tool calls, without what was asked.

### Brain, Gardener, README Diagram

- Brain keeps sessions, and Gardener keeps data in a key store, until you ask. README Diagram sets a cookie `rd_nonce` for 10 minutes during GitHub sign-in.

### Flisk website and command line (flisk.sh)

- The site has no accounts and no cookies, only the visit counts above; it loads icons and scripts from jsDelivr and cdnjs and badges from Product Hunt, Toolradar and DevHunt, which see your IP address. The command line installer and npm packages are separate downloads from GitHub and npm.

### GEL (gel.flisk.si)

- The site sets no cookies and runs no analytics. The GitHub Action and command line tool run on your machine or your repository's runners.

### Games (games.flisk.si)

- Games lists browser games that other people host. An opened game runs in a frame on its author's site, under its author's rules: Flisk does not control what it shows, stores or sends, and the list does not check for ads or tracking. To report one, press "Report this game" on its page.
- Your browser keeps `theme` (light or dark) and `saved:<your login>` (the games you press Save on) until you clear it. Neither is sent anywhere.
- Only when you sign in with GitHub: the cookie `__Host-games_state` for 10 minutes, and the cookie `__Host-games_session` with a record of your GitHub login in Cloudflare KV for 30 days or until you sign out. Your picture loads from github.com.
- A game's picture may load from its own site, which then sees your IP address.

### Fleet (fleet.flisk.si)

- You sign in with GitHub. Fleet keeps a signed session cookie in your browser (the session is not stored on a server), and your GitHub login and numeric id.
- Fleet keys: only a SHA-256 hash, the name, your login, and when the key was created and last used. Revoking a key deletes it.
- Provider keys you connect are encrypted (AES-GCM); only the last four characters stay readable, and disconnecting deletes the key. Provider keys sent in request headers are used for that call and never stored.
- Pods and usage, in Cloudflare D1: provider, size, price, start and stop times, failed providers, and one row per pod call with time, status, duration and, for a run, the first 200 characters of the command and its exit code, or for a file call the path. What looks like a secret in a command is hidden first, but that cannot catch every one. Environment variables are not recorded. MCP tool calls are only counted, per tool.
- On account.flisk.si you can download or delete what Fleet keeps about you. A deletion first stops the pods Fleet has a key for; if one cannot be stopped, nothing is deleted.
- When a script of a Fleet page fails in your browser, Fleet sends Traces the first part of the page's path, the type of the error, the script and line, and the version of Fleet. Never words of the error message, your name or anything you typed. 14 days.

### Still Supported and Actions Pin Check

- You send a repository address, a product name, or file names and contents. The page puts the repository in its own address, so it can stay in your browser history.
- For a repository check, files are read from GitHub. Still Supported also sends product names to endoflife.date; Actions Pin Check reads the public ref list of each action on github.com. Your files are not sent to them, and the server does not add your IP address.
- Repository reports are cached up to 1 hour (Still Supported) or 10 minutes (Actions Pin Check), and lookups up to 48 hours and 20 minutes; another person asking for the same repository can get the same report. Pasted files and their reports are not cached or stored.
- To limit abuse, requests are counted per hour by IP address (IPv6: the /64 block), in server memory only. Only unexpected errors are logged; such a message can include part of what you sent.

### Email Domain Score

- You send a domain and optionally a DKIM selector. Enter a domain, not an email address: the whole text reaches the server and, on the web page, your browser history. No account, database, AI model or cookies; no mail is sent or read.
- Cloudflare's DNS resolver gets the names to look up, and a domain that publishes MTA-STS gets one request for its policy file, without your IP address.
- A result is cached up to 10 minutes and can be shown to anyone checking the same domain. Uncached checks are counted per hour by IP address, in memory only. Only unexpected errors are logged.

### Link Preview Check

- You send a page address. Do not check addresses that contain passwords or tokens. The address is in the request URL and can stay in your browser history.
- The service requests that page and its preview image; those hosts see the address and that the request comes from LinkPreviewCheck. Host names are looked up with Cloudflare's resolver. The preview image loads in your browser only if you click for it.
- A report is cached for 10 minutes by address and can be shown to others. MCP tool calls are only counted, per tool. Uncached checks are counted per hour by IP address, in memory only. Only unexpected errors are logged, and can include the address.

### Real Package

- You send a registry name and package names. They are part of the request address on the website and API. Do not send names you need to keep private.
- For an uncached check the server asks registry.npmjs.org, api.npmjs.org, pypi.org or pypistats.org, without your IP address.
- Results are cached up to 10 minutes and shared between people. Uncached checks are counted per hour by IP address, in memory only. No cookies or browser storage of its own; its pages are counted as on every Flisk site, see [Visit counts](#visit-counts). Only unexpected errors are logged.

### Product updates (updates.flisk.si)

- Only when you press "Notify me": the address your browser gives us for notifications, the two keys that go with it and the date. No account, name or email. It is kept until you press "Turn off", or until your browser maker says the address no longer works.
- **Who receives it:** each notification goes, encrypted so that only your browser can read it, through your browser maker's push service (Google, Mozilla, Apple or Microsoft), which sees your IP address and when a message arrives.
- To slow down floods, a count per IP address is held in the server's memory for a short time. It is never stored.

### Other products

We have not yet written down what the other Flisk products keep. Ask us and we will answer for the one you used.

## Who receives data

The services below receive your IP address and browser details when they deliver a page or run a feature. Their own policies apply, and we do not control them.

- [GitHub Pages](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) hosts flisk.si, and [GitHub](https://github.com) signs you in. GitHub also serves the typeface, Flisk Sans: its files load from raw.githubusercontent.com (the stylesheet comes from flisk.si), so GitHub receives your IP address when a page loads. The code font, JetBrains Mono, loads the same way.
- [Cloudflare](https://www.cloudflare.com/privacypolicy/) sits in front of the sites, runs the analytics and Flisk Login, and stores the visit counts.

We have not read the web servers' own logs. What GitHub and Cloudflare keep in them, and for how long, is in their policies. We never sell your data and never share it for advertising.

## Transfers outside your country

Cloudflare and GitHub are US companies and may process data in the United States and in other countries. The safeguard for a transfer from the EU, the UK or Brazil is the one each provider states in its own policy, such as the EU–US Data Privacy Framework or standard contractual clauses.

## Your rights

Under the EU and UK GDPR you can ask for access to your data, correction, erasure, restriction, a copy you can move (portability), and you can object to processing based on legitimate interests. Where we rely on consent you can withdraw it at any time. Under Brazil's LGPD (Article 18) you can ask whether we process your data, for access, correction, anonymisation or deletion, portability, information about who receives it, and you can revoke consent. Under California law (CCPA/CPRA) you can ask what we hold, to delete or correct it, and to opt out of sale or sharing. **We do not sell or share personal data**, so there is nothing to opt out of, and we do not treat you worse for asking.

**How:** write to <!--email_off-->[hello@flisk.si](mailto:hello@flisk.si)<!--/email_off--> and say which site and what you want. We answer within the time the law sets, one month under the GDPR. Some data we cannot find by person: the daily visitor code cannot be traced back to you, so a request about visit counts cannot be answered for one person. We may ask for proof that the account is yours before we give or delete account data.

## Complaints

You can complain to a data protection authority. In the EU, use the one in the country where you live or work (the [list is at the EDPB](https://www.edpb.europa.eu/about-edpb/about-edpb/members_en)). In the UK it is the [ICO](https://ico.org.uk). In Brazil it is the [ANPD](https://www.gov.br/anpd). In California it is the [California Privacy Protection Agency](https://cppa.ca.gov). Because Flisk names no legal entity, we cannot say which authority leads; use the one where you live.

## Children

Flisk does not ask for your age and does not use data for advertising. Games are likely to be used by children.

## Payments

flisk.si takes no payment. A Flisk product that takes payment is listed above, with who takes it and what that provider keeps.

## Changes

When this page changes, the date at the top changes too, and the edit is public in the site's [history on GitHub](https://github.com/flisk-sh/flisk.si/commits/main/privacy.md).
