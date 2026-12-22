---
layout: legal
title: Privacy
description: Who runs Flisk, what flisk.si and the Flisk products store about you, why, for how long, who receives it, and your rights.
permalink: /privacy/
updated: 2026-12-22
---

> **Missing facts (owner to supply before this page goes live).** The legal operator's name, country and postal address, whether customers pay, and the minimum age. They are marked **[owner to provide]** below. Nothing here is guessed.

This page is the shared privacy notice for all Flisk sites. It is an engineering description of what the code does, written from the code, and it is not legal advice. Each Flisk product links here and adds only what is its own on its own privacy page.

## Who runs Flisk

- **Operator:** **[owner to provide: name of the person or company that runs Flisk]**
- **Country and postal address:** **[owner to provide]**
- **Contact for everything on this page:** <!--email_off-->[hello@flisk.sh](mailto:hello@flisk.sh)<!--/email_off-->. A person reads it. We have not named a data protection officer; this address is the contact point.

## What is the same on every Flisk product

### Visit counts

- **What:** Page path, time, where the visit came from, country, region and city worked out from the IP address, browser, operating system and device kind, the browser's first language, and a **visitor code**, a hash of a secret, the day, the site, the IP address and the browser, so it is different every day and on every site. The IP address and full browser string are used to make the code and are not stored.
- **Why, and our legal basis:** To know which pages are read. Legitimate interests (GDPR Article 6(1)(f), LGPD Article 7 IX).
- **Kept for:** Three months at Cloudflare. We cannot delete a single record earlier.
- **Where this comes from:** [Flisk Analytics privacy notes](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md)

### Clicks and scrolls

- **What:** On sites that turn them on: place of a click, page, device kind and what was clicked. No visitor code, no tab id, no IP address, nothing typed into a field. Not recorded when your browser sends Do Not Track or Global Privacy Control.
- **Why, and our legal basis:** To see where a page confuses people. Legitimate interests.
- **Kept for:** No end date is coded for these tables yet. Ask us to delete them.
- **Where this comes from:** Same notes

### Sign-in with GitHub

- **What:** At `login.flisk.si`, for Flisk products that have accounts. We get your GitHub login name and number. The GitHub token is thrown away at once; Flisk Login stores nothing. The proof that you signed in is a signed token that lasts **60 seconds** and is valid for one site only.
- **Why, and our legal basis:** To let you use your account. Performing what you asked for (GDPR Article 6(1)(b), LGPD Article 7 V).
- **Kept for:** A product that signs you in keeps its own session; see its page. If you also connect GitHub for reading, the sealed grant lasts **8 hours**, is never stored by Flisk Login, and is limited to read-only requests.
- **Where this comes from:** [Flisk Login README](https://github.com/flisk-sh/login#readme)

### Sign-in cookies of Flisk Login

- **What:** `login_state` (lasts 600 seconds, protects the sign-in) and `login_thor` (600 seconds, for connecting a Thor store).
- **Why, and our legal basis:** Needed to complete the sign-in you started.
- **Kept for:** 600 seconds
- **Where this comes from:** Same README and `src/index.js`

### Preference cookies

- **What:** Set only when you use the feature, one year each, none for tracking or ads: `flisk_lang` (language), `flisk_theme` (bar look), `flisk_pins` and `flisk_recent` (tools you pinned or opened in the bar), `flisk_map` (hides the map on flisk.si, set only if you hide it). The bar's cookies are shared by every `*.flisk.si` site.
- **Why, and our legal basis:** To remember your choice. They are stored only because you asked for the feature.
- **Kept for:** One year
- **Where this comes from:** `assets/site.js` and `assets/bar.js` in [flisk.si](https://github.com/flisk-sh/flisk.si)

### Browser storage of the analytics script

- **What:** Not cookies: `_fa` in `sessionStorage` (a random tab id that joins the pages of one visit, gone when the tab closes), `_fo` in `sessionStorage` (the name of a link from a Flisk page on GitHub, gone when the tab closes), and `f_no` in `localStorage` (only if you open a page with `#flisk-ignore` to not be counted; `#flisk-count` removes it).
- **Why, and our legal basis:** To join pages into one visit and to honour your opt-out.
- **Kept for:** Until the tab closes (`_fa`, `_fo`) or until you remove the opt-out (`f_no`)
- **Where this comes from:** [Flisk Analytics privacy notes](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md)

### Analytics sign-in

- **What:** For owners of tracked sites only: `fa_sess` (7 days), `fa_state` and `fa_next` (600 seconds), `fa_fresh` (120 seconds), plus the site list, API key hashes and GitHub login of the owner.
- **Why, and our legal basis:** To show owners their numbers.
- **Kept for:** 7 days for the cookie. Rows stay until the owner removes the site or key.
- **Where this comes from:** Same notes


Flisk Analytics sets no cookie on visitors of the sites it counts. Whether storing the tab id on your device needs your consent under the EU ePrivacy rules is a legal question that we have not had a lawyer answer. We use it only to join pages of one visit, and `#flisk-ignore` turns counting off.

A Flisk product with its own data, such as chat history, uploads or games, lists it on its own privacy page. That page must say what is stored, why, for how long and who receives it.

## Who receives data

The services below receive your IP address and browser details when they deliver a page or run a feature. Their own policies apply, and we do not control them.

- [GitHub Pages](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) hosts flisk.si, and [GitHub](https://github.com) signs you in.
- [Cloudflare](https://www.cloudflare.com/privacypolicy/) sits in front of the sites, runs the analytics and Flisk Login, and stores the visit counts.
- [Google Fonts](https://policies.google.com/privacy) serves fonts for the Flisk bar today, so Google sees your IP address when the bar loads. Flisk intends to serve fonts itself ([gel ADR 0020](https://github.com/flisk-sh/gel/blob/main/docs/adr/0020-every-site-meets-one-legal-baseline.md)); this line changes when that is done.

We have not read the web servers' own logs. What GitHub and Cloudflare keep in them, and for how long, is in their policies. We never sell your data and never share it for advertising.

## Transfers outside your country

Cloudflare and GitHub are US companies and may process data in the United States and in other countries. The safeguard for a transfer from the EU, the UK or Brazil is the one each provider states in its own policy, such as the EU–US Data Privacy Framework or standard contractual clauses. We have not made separate contracts with them and cannot point to a code or document that does.

## Your rights

Under the EU and UK GDPR you can ask for access to your data, correction, erasure, restriction, a copy you can move (portability), and you can object to processing based on legitimate interests. Where we rely on consent you can withdraw it at any time. Under Brazil's LGPD (Article 18) you can ask whether we process your data, for access, correction, anonymisation or deletion, portability, information about who receives it, and you can revoke consent. Under California law (CCPA/CPRA) you can ask what we hold, to delete or correct it, and to opt out of sale or sharing. **We do not sell or share personal data**, so there is nothing to opt out of, and we do not treat you worse for asking.

**How:** write to <!--email_off-->[hello@flisk.sh](mailto:hello@flisk.sh)<!--/email_off--> and say which site and what you want. We answer within the time the law sets, one month under the GDPR. Some data we cannot find by person: the daily visitor code cannot be traced back to you, so a request about visit counts cannot be answered for one person. We may ask for proof that the account is yours before we give or delete account data.

## Complaints

You can complain to a data protection authority. In the EU, use the one in the country where you live or work (the [list is at the EDPB](https://www.edpb.europa.eu/about-edpb/about-edpb/members_en)). In the UK it is the [ICO](https://ico.org.uk). In Brazil it is the [ANPD](https://www.gov.br/anpd). In California it is the [California Privacy Protection Agency](https://cppa.ca.gov). The authority for the operator's own country: **[owner to provide, once the operator is named]**.

## Children

**[owner to provide: the minimum age for Flisk products]**. Flisk does not knowingly build profiles of children and does not use data for advertising. Products that children are likely to use, such as games, say so on their own page.

## Payments

**[owner to provide: whether customers pay anywhere in Flisk, and who takes the payment]**. flisk.si itself takes no payment.

## Changes

When this page changes, the date at the top changes too, and the edit is public in the site's [history on GitHub](https://github.com/flisk-sh/flisk.si/commits/main/privacy.md).
