# ADR-0006: The first page opens in the visitor's language

- Status: Accepted
- Date: 2026-12-26
- Follows [flisk-sh/.github ADR-0016](https://github.com/flisk-sh/.github/blob/main/docs/adr/0016-the-browser-picks-the-language-the-country-picks-the-cities.md)

## Context

The first page and `/everything/` exist in English, Dutch, German and Hindi, but a first-time visitor always got English and had to find the picker. The rule for all of Flisk is now: the address, then an earlier choice, then the browser's language, then English. Search and Maps already follow it.

## Decision

1. The edge Worker picks the language for `/` and `/everything/` and serves that page at the same address. It never redirects, and it does not look at the country.
2. `/nl/`, `/de/`, `/uk/` (added 2026-12-27) and `/hi/` always stay in their own language. `/?lang=en` always gives English.
3. The answer says `Vary: Accept-Language, Cookie` and may be kept only by the visitor's own browser. It carries no `ETag` or `Last-Modified`: all languages are built together, so a date cannot tell them apart.

## Consequences

- Google's crawler sends no `Accept-Language`, so it keeps getting English at `/`. The canonical and `hreflang` links are unchanged and name each language's own address.
- Past the Worker's daily limit visitors reach the static pages. Then `/` is English again, and the script on the page still forwards a visitor who chose a language before.
- `/` and `/everything/` are fetched again on every visit instead of being kept for ten minutes.
- The choice counts on every flisk.si site that reads the cookie ([ADR-0017](https://github.com/flisk-sh/.github/blob/main/docs/adr/0017-one-language-choice-for-every-flisk-si-site.md)).
