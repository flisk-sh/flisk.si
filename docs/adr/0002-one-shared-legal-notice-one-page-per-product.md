# ADR-0002: One shared legal notice, and one page per product

- Status: Accepted
- Date: 2026-12-22
- Carries out rule 2 of [flisk-sh/gel ADR 0020](https://github.com/flisk-sh/gel/blob/main/docs/adr/0020-every-site-meets-one-legal-baseline.md)

## Context

Flisk is many small sites. Each needs a privacy page, terms and a way to report content. Written separately, they drift apart, and the facts that are the same everywhere (who runs Flisk, sign-in, preference cookies, analytics, people's rights, the services we use) are said many times, each time a little differently. flisk.si and flisk.sh already said different things about the analytics tracker.

## Decision

1. **flisk.si holds the shared notice:** `/privacy/` (who runs Flisk, what is the same on every product, legal basis, retention, recipients, transfers, rights, complaints), `/terms/` (content rules, removal and appeal, AI output) and `/report/` (copyright and illegal content). They are linked from every footer.
2. **Each product has its own privacy page** that links to the shared notice and lists only its own facts: what it stores, why, for how long and who receives it. The product's page is written from its code.
3. **Facts come from code.** A line on these pages names the file or notice it comes from. What we cannot show, we do not claim: no "compliant", no certificate, no named agent that is not registered.
4. **Facts only the owner has** (the operator's name and address, whether customers pay, the minimum age) are marked on the page as missing, and the page is not merged until they are filled in.

## Considered options

- **A full policy on every product.** Rejected: the same text is kept in many places, and one of them is always out of date.
- **One page for everything, with no product pages.** Rejected: a product's own data (chat history, uploads, scores) cannot be known by the shared page, and the shared page would not stay true.
- **A bought policy generator.** Rejected: it does not read our code.

## Consequences

- A change to sign-in, the bar's cookies or the analytics tracker is a change to `privacy.md` here, in the same pull request or the next.
- A product that stores something new edits its own privacy page and not this one, unless it is now the same everywhere.
- flisk.sh's pages link to these terms and say the same about the tracker.
