---
layout: legal
title: Developers
description: Build against Flisk with the public API, OpenAPI spec, MCP servers and an API key.
permalink: /developers/
---

This page is the starting point for building on Flisk with an agent or a script. Everything here is public and most of it needs no account.

## Public API and OpenAPI

The machine-readable entry points are static files:

- [OpenAPI spec](https://flisk.si/openapi.json): OpenAPI 3.1, the full contract for the public endpoints.
- [Site info](https://flisk.si/api/site.json): name, description, docs, llms.txt, OpenAPI and developer links as JSON.

Only these two endpoints exist today. Anything else under `/api/` returns a structured JSON 404. The spec lists each operation, its response schema and the shared error shape.

## MCP servers

Flisk products expose MCP servers so Claude, Claude Code, Cursor, Codex and Gemini CLI can use them directly. Start at [flisk.sh/mcp](https://flisk.sh/mcp/) for the list and install steps, or see [Flisk Marketplaces](https://github.com/flisk-sh/flisk-marketplaces).

## API keys

Some products issue keys for their own API. Free keys, no card:

- [Flisk Inference](https://inference.flisk.si): a free AI model for your app.
- [Pages](https://pages.flisk.si): publish a page.

Keys are per product; this site does not issue or store any.

## Quickstart and sandbox

- [Quickstart](https://flisk.sh/docs/quickstart/): install the CLI and start your first app.
- [Sandbox](https://flisk.sh/sandbox/): try Flisk without touching your machine.

## Support

Questions: <!--email_off-->[hello@flisk.sh](mailto:hello@flisk.sh)<!--/email_off-->, or open an issue on the project's [GitHub repository](https://github.com/flisk-sh). Security problems: see [Contact](/contact/).
