# ADR-0012: The Claude catalogs are in the bar, and Flisk Tools is not

- Status: Accepted, 2026-12-29

## Context

Flisk Tools, one store for skills, tools and apps, became [one catalog for each kind of thing](https://github.com/flisk-sh/awesome-claude-skills/blob/main/docs/adr/0001-one-repository-for-each-catalog.md). tools.flisk.si redirects, and Skill News moved from skills.flisk.si to skill-news.flisk.si.

## Decision

1. The bar has a menu "For Claude" with the four catalogs: skills, apps, agents and MCP servers.
2. Flisk Tools leaves the list. Its icon stays, for Awesome Claude Skills.
3. The three new sites get the header of [ADR 0011](0011-a-site-without-a-header-gets-one.md), with links to the other catalogs, so a visitor who came to the wrong one is a click away from the right one.

## Consequences

- A visitor who looks for developer tools finds them under DevEx Roadmap.
- The number of skills in the text has to be changed by hand.
