# flisk.si

The front page of Flisk, and one page that links to everything the [Flisk](https://flisk.sh) org builds: products, MCP servers, plugins, templates and examples.

## Change the list

Every link is one entry in [`_data/catalog.yml`](_data/catalog.yml): `name`, `url` and one plain sentence in `text`. Add `bar: true` to show it in the shared bar.

The bar's pills come from `bar.menus` in the same file: **Everyday** (Search, Maps, Translate, Library), **Desk** (Studio, Pages), **Play** (Videos), **Learn**, and one **Build** pill. A menu with no `group` is a pill of its own; menus that share a `group` (Cloud, Growth, Local and Tools share `Build`) sit under one pill, each label a heading in its panel. The home page footer is built from the same list, so the two never drift. Menu labels are translated in `assets/bar.js` and `_data/i18n/*.yml`.

## The first page

The first page (`_includes/home.html`) has the Ask AI box, eight everyday apps and two doors: business and developers. The full list is on [`/everything/`](https://flisk.si/everything/) (`_includes/everything.html`). Why: [ADR 0001](docs/adr/0001-first-page.md). The pictures in the doors are real screenshots (`assets/shots/`). When Grow or Platform changes its look, take them again with `bash scripts/shots.sh`, look at each file, and commit.

## Checks

Every other Flisk site loads `assets/bar.js`, which is built from the catalog, so a mistake goes live everywhere. Pull requests run `.github/workflows/ci.yml`: `ruby scripts/check_catalog.rb` (the YAML parses, each item has a name, url, text and an icon that exists in `assets/icons`), `bundle exec jekyll build`, and `node --check _site/assets/bar.js`. Run the first locally before you push.

A pull request that changes the bar, the map, the footer or their data also runs `.github/workflows/bar-live.yml`: it builds the site, swaps the built `bar.js`, `bar-map.js` and `footer.js` into real pages of seven Flisk sites in Chrome (light and dark, phone to wide desktop) and checks one bar 65px high, no sideways scroll, the list search, Escape and focus, the map, and that every map and footer link answers. The run keeps a picture of every page. When it and the other checks pass, gel's merge-green job merges a `claude/*` pull request by itself; label it `hold` to stop that. The same test runs each night on the live files and opens an issue when it fails. Run it locally with `node scripts/bar-live-test.mjs --swap _site/assets` (it needs `playwright-core` and Chrome). To undo a merge, revert its commit on `main`.

## Languages

The first page and `/everything/` are in English (`/`), Dutch (`/nl/`), German (`/de/`), Ukrainian (`/uk/`) and Hindi (`/hi/`). Each page comes from one template for all five (`_includes/home.html`, `_includes/everything.html`); the Dutch, German, Ukrainian and Hindi words live in `_data/i18n/nl.yml`, `de.yml`, `uk.yml` and `hi.yml` (interface strings, section titles and texts, and each item's sentence keyed by its url). An item with no translation falls back to the English text from `catalog.yml`. When you add a catalog item, add its sentence to all four files. Each page has `hreflang` links, a canonical URL and a sitemap entry, and the language switchers remember the choice in a `flisk_lang` cookie shared by every flisk.si site. `/` and `/everything/` open in the remembered language, else the browser's, else English: the edge Worker serves that page at the same address, with no redirect ([ADR 0006](docs/adr/0006-the-first-page-opens-in-the-visitors-language.md)). `ruby scripts/check_i18n.rb` checks the data files, and `--built` checks the built pages after `jekyll build`. The shared bar (`assets/bar.js`) translates its own labels from the `<html lang>` of the page it sits on; product names and the sentences under them stay English.

## For agents: llms.txt and Markdown

`/llms.txt` ([llmstxt.org](https://llmstxt.org)) and the Markdown copies of the home page (`/index.md`, `/nl/index.md`, `/de/index.md`, `/uk/index.md`, `/hi/index.md`) are built from `_data/catalog.yml` and `_data/i18n/`, so a new catalog item shows up in all of them with no extra edit. The Markdown comes from `_includes/home_md.txt`. The per-product page lists in `llms.txt` come from `_data/pages.yml`, which `ruby scripts/build_pages.rb` writes by reading each product site's `/llms.txt` and `/sitemap.xml` (needs network; run it when a product adds pages, then commit the file). `/sitemap.xml` lists every live Flisk site: the pages of flisk.si, the front page of each other site, then the other pages from each site's own sitemap. When you add a page to flisk.si, add its address there; GEL fills in the other sites (flisk-sh/gel ADR 0066). `/robots.txt` also names the sitemap of every product, from the hosts in `_data/catalog.yml`. `check_i18n.rb --built` fails on a host that is not ours, a site without its front page, a file, a duplicate or a missing page.

The site is static, so there is no `Accept: text/markdown` switch: agents use the `.md` addresses.

## The Flisk bar

Any Flisk site can show the same slim strip of product links at the top of its page:

```html
<script src="https://flisk.si/assets/bar.js" defer></script>
```

It sits in the page flow, keeps its styles to itself, and marks the site it is on.

Its menus are frosted glass: the panel colour, a little see-through, over a blur of the page. They are solid where the browser has no blur or the visitor asked for less transparency. The groups of a wide menu flow down balanced columns, and the panel scrolls when the window is short. A product shows a label only when it is not in the usual phase: **New**, **Experimental**, **Production** or **Archived**. *Active* is the usual phase and is not shown.

There are two ways into the products. The grid icon (the **Products** menu on a site without its own card) opens the list, with search and pinned tools. The map icon next to it opens the product map (`assets/bar-map.js`): pick who you are, and arrows show how the products connect. The map shows on windows 760px and wider, and its script loads the first time the pointer or keyboard reaches the bar. `?flisk_map=0` hides the map icon and remembers it; `?flisk_map=1` shows it again.

The shared footer is a second script, `https://flisk.si/assets/footer.js`. It is one framed card on a quiet band: on the left the name, the flagship's sentence (`bar.first_title`) and one button to it (`bar.first_label`); on the right every menu of the bar in four columns; below, the open source line, Discord, email, Privacy and Terms. On the flagship itself the button leads to flisk.si instead. It takes the colour of the page it is on, light or dark.

Its right end has a pink ♥ Help us explore more button to GitHub Sponsors. To restyle the rest of the bar (say, a colourless look), target `flisk-bar::part(tone)`: every part except that button carries it, so `flisk-bar::part(tone) { filter: grayscale(1) }` greys the bar and keeps the button pink.

Next to it sits a green key pill, `Get a free API key`, which links to `https://inference.flisk.si/?section=keys&utm_source=<the site's host>&utm_medium=bar&utm_campaign=free-key` (analytics shows Source=<site>, Channel=bar, Campaign=free-key). It is opt-in: a site shows it only when its script tag carries `data-free-key` (sites that use keys, such as fleet and chat); every other site, pages.flisk.si included, gets no pill. A site that hands out its own keys (fleet) adds `data-key-url="/console?section=keys"`, a path on its own origin, and the pill goes there instead; a value that is not on the site's own origin is ignored. It is also left out on inference.flisk.si itself. On the compact bar (phones, and any window where the full bar does not fit) the pill is hidden and the same entry sits at the top of the Products menu. `ruby scripts/check_bar.rb` checks it.

## The share card

`og.png` (1200x630) is the image link previews show. It is built from `scripts/og.py`, which inlines the mark and product icons from `assets/`:

```bash
python3 scripts/og.py && rsvg-convert -w 1200 -h 630 scripts/og.svg -o og.png
```

## The address: flisk.si

GitHub Pages serves this repo at `flisk.si` (the `CNAME` file). The domain's DNS lives in Cloudflare, zone `flisk.si`:

| Type | Name | Content | Proxy |
|---|---|---|---|
| A | `@` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (four records) | DNS only until the certificate is issued |
| AAAA | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` (optional) | same |
| CNAME | `www` | `flisk-sh.github.io` | DNS only |

Delete the old `A` records for `@` (`216.24.57.16` and `216.24.57.18`, Render) first: while they exist the apex shows Cloudflare error 1000. Then turn on **Enforce HTTPS** in the repo's Pages settings.

## Run it locally

```bash
bundle install
```

```bash
bundle exec jekyll serve
```

Plain Jekyll, no plugins. MIT licensed.

## Product updates

[updates.flisk.si](https://updates.flisk.si) lists what is new and sends it as a browser notification ([ADR 0010](docs/adr/0010-product-updates-as-browser-notifications.md)). It is the Worker in `workers/updates`; one update is one file in [`updates/`](updates/README.md). A file added there is sent when it is merged, so such a pull request waits for the owner. Tests: `node --test scripts/updates.test.mjs`.
