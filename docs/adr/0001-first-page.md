# ADR-0001: A first page with an Ask AI box, everyday apps and two doors

- Status: Accepted
- Date: 2026-12-22
- Carries out step 3 of [flisk-sh/.github ADR-0003](https://github.com/flisk-sh/.github/blob/main/docs/adr/0003-product-names.md)

## Context

The first page of flisk.si listed 81 links for everyone. A person who wants a map and a person who deploys an app got the same long list, and could not tell which links were for them.

## Decision

1. **The big box is Ask AI.** It opens Chat and asks the question. A second, quieter button searches the web. Enter means Ask AI. The owner chose this over search first.
2. **Below it are eight everyday apps:** Search, Maps, Translate, Library, Videos, Games, Studio and Chat.
3. **Then two doors:** "For business" and "For developers". The developer door opens platform.flisk.si. The business door opens Grow until business.flisk.si exists.
4. **The full list moves to /everything/,** with its filter. Old links to a section, such as flisk.si/#publish, go there.
5. **Both pages come in English, Dutch, German and Hindi.**

## Considered options

- **Search first.** Rejected by the owner. "Ask for it. Get a link." is what Flisk promises, and other search pages already exist.
- **Keep the list under the new page.** Rejected: the page would still be 81 links long.

## Consequences

- Pages, Citable, Flisk CLI and Studio lose their large pictures on the first page. They are on /everything/, in the shared bar, and Studio is one of the eight apps.
- Ask AI sends the question at once (`submit=1`). Chat accepts that from flisk.si and not from other sites, so a link in an email cannot send a question for someone. The example links only fill in Chat's box, so the visitor can change the words first.
- When business.flisk.si is live, only the link and the words of the business door change.
