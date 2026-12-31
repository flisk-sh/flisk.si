// Flisk's own stream (docs/adr/0016): every release of every public flisk-sh repository, and what was added, without a model.
//   node press/releases.mjs
// Releases come from git tags and the commit titles between them; additions from _data/catalog.yml.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { esc, listed, write } from './build.mjs';

const ORG = 'https://github.com/flisk-sh';
const VERSION = /^v?(\d+)\.(\d+)\.(\d+)$/;
const RANKER = 'https://ranker.flisk.si';
/** Our repositories open on Ranker too, never straight on GitHub. */
const repoOf = (url) => url.match(/^https:\/\/github\.com\/flisk-sh\/([^/#?]+)/)?.[1];
/** Ranker has a page for some of our repositories only; for the others a click stays on this blog. */
export const ours = (url, ranked) => {
  const repo = repoOf(url);
  if (!repo) return url;
  return ranked.has(repo) ? `${RANKER}/flisk-sh/${repo}` : '/blog/releases/';
};

const order = (tag) => tag.match(VERSION).slice(1).map(Number);
const newer = (a, b) => { const x = order(a), y = order(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

/** A commit title a reader cares about, said plainly; null for upkeep. */
export function change(subject) {
  const m = subject.replace(/\s*\(#\d+\)\s*$/, '').match(/^(?:(\w+)(?:\(([^)]*)\))?(!)?:\s*)?(.+)$/);
  const [, type, scope, breaking, text] = m;
  if (/^(raise|rebuild|set) (the )?(version|cli\/dist)/i.test(text)) return null;
  if (/^(chore|ci|docs|test|tests|build|refactor|style|release|revert)$/i.test(type ?? '') || (!type && /^(bump\b|merge\b|release\b|v?\d+\.\d+)/i.test(text)) || /deps/i.test(scope ?? '')) return null;
  const group = breaking ? 'changed' : type === 'feat' ? 'added' : type === 'fix' ? 'fixed' : 'changed';
  return { group, text: text[0].toUpperCase() + text.slice(1) };
}

// Logos are the files flisk-emoji delivers to assets/icons. A repository named differently from its app, or with no app, is named here.
const ICONS = { 'readme-score': 'readme-checker', pages: 'put-my-page-online', 'flisk-emoji': 'emoji', 'create-flisk': 'flisk-cli', '.github': 'flisk-cli', releases: 'package', 'create-microservices': 'package', linux2wasm: 'lab', md2html: 'doc' };
const has = (name) => Boolean(name) && existsSync(new URL(`../assets/icons/${name}.svg`, import.meta.url));
export const icon = (repo) => [ICONS[repo], repo, repo.startsWith('flisk-template-') && 'template', repo.startsWith('codeql-') && 'checks'].find(has) ?? 'checks';
/** An app's own logo, by its host, wins over the plainer one the catalog's menu gives it. */
export const own = (url, listed) => {
  const host = url.match(/^https:\/\/([a-z0-9-]+)\.flisk\.si\b/)?.[1];
  return [host === 'mcps' ? 'flisk-mcp' : host, listed].find(has) ?? listed;
};
const logo = (name) => `<img class="p-logo" src="/assets/icons/${has(name) ? name : 'package'}.svg" alt="" width="44" height="44" loading="lazy">`;

const day = (iso) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const month = (iso) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const slug = (r) => `${r.repo.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '')}-${r.tag.replace(/^v/, '').replace(/\./g, '-')}`.toLowerCase();
const art = (k) => `<img class="p-art" src="/assets/press/art/${k}.svg" alt="" width="480" height="320">`;
const hero = (kicker, title, lead, drawing) => `<header class="p-wrap p-hero"><div><p class="p-kick">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="p-lead">${esc(lead)}</p></div>${art(drawing)}</header>`;
const LABELS = { added: 'New', changed: 'Changed', fixed: 'Fixed' };
/** A release has a page of its own when there is something to read. */
const worth = (r) => r.changes.length >= 2;
/** Google is asked to index only a release with enough to read: a thin page costs the others their visit. */
const FULL = 4;
/** The line a release is told by: something new first, then a fix. */
const lead = (r) => ['added', 'fixed', 'changed'].map((g) => r.changes.find((c) => c.group === g)).find(Boolean)?.text;
const summary = (r) => Object.entries(LABELS).map(([g, l]) => { const n = r.changes.filter((c) => c.group === g).length; return n ? `${n} ${l.toLowerCase()}` : ''; }).filter(Boolean).join(', ') || 'upkeep only';
const href = (r, ranked) => (worth(r) ? `/blog/releases/${slug(r)}/` : ours(`${ORG}/${r.repo}`, ranked));
const card = (r, ranked) => `<a class="p-card" href="${esc(href(r, ranked))}"><span class="p-kick">${day(r.date)}</span><span>${logo(icon(r.repo))}<h3>${esc(r.repo)} <span class="p-g">${esc(r.tag)}</span></h3><p>${esc(lead(r))}</p></span><span class="p-who">${summary(r)}</span></a>`;

export function releasePage(r, ranked = new Set()) {
  if (!worth(r)) return null;
  const title = `${r.repo} ${r.tag}: ${lead(r)}`.slice(0, 110);
  const description = `${r.repo} ${r.tag}, released on ${day(r.date)}: ${summary(r)}.`;
  const groups = Object.entries(LABELS).map(([g, l]) => { const list = r.changes.filter((c) => c.group === g); return list.length ? `<h2>${l}</h2>\n<div class="p-list">\n${list.map((c, i) => `<div class="p-r"><span class="p-no">${i + 1}</span><span class="p-dot p-${g}"></span><span><h3>${esc(c.text)}</h3></span></div>`).join('\n')}\n</div>` : ''; }).filter(Boolean).join('\n');
  return {
    path: `blog/releases/${slug(r)}`, kind: 'release', title, description, noindex: r.changes.length < FULL,
    body: `${hero(`${day(r.date)} · release`, `${r.repo} ${r.tag}`, description, 'release').replace('<p class="p-kick">', `${logo(icon(r.repo))}<p class="p-kick">`)}\n<div class="p-wrap">\n${groups}\n<nav class="p-chips">${ranked.has(r.repo) ? `<a class="p-chip" href="${RANKER}/flisk-sh/${esc(r.repo)}">${esc(r.repo)} on Ranker</a>` : ''}<a class="p-chip" href="/blog/releases/">All releases</a></nav>\n</div>\n<p class="p-wrap p-note">The lines are the titles of the changes in this release. A fixed template made this page, without AI.</p>`,
  };
}

const page = (title, description, body) => `---\nlayout: press\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\n---\n${body}\n`;

export function changelog(every, ranked = new Set()) {
  const all = every.filter((r) => r.changes.length); // a release with nothing to tell is not listed
  const months = Object.groupBy(all, (r) => month(r.date));
  const title = 'Flisk releases';
  const description = `Releases of Flisk's open-source projects that changed something you would notice: ${all.length} of them, across ${new Set(all.map((r) => r.repo)).size} projects.`;
  return page(title, description, `${hero('Changelog', title, description, 'release')}\n<div class="p-wrap">\n<nav class="p-chips"><a class="p-chip" href="/blog/new/">What is new in Flisk</a><a class="p-chip" href="https://updates.flisk.si">Get a notification for the big ones</a></nav>\n${Object.entries(months).map(([m, list]) => `<h2>${m}</h2>\n<div class="p-cards">\n${list.map((r) => card(r, ranked)).join('\n')}\n</div>`).join('\n')}\n</div>`);
}

export function additions(items, ranked = new Set()) {
  const months = Object.groupBy(items, (i) => month(i.date));
  const title = 'What is new in Flisk';
  const description = `${items.length} products, tools and templates, by the month they arrived.`;
  return page(title, description, `${hero('New', title, description, 'new')}\n<div class="p-wrap">\n<nav class="p-chips"><a class="p-chip" href="/blog/releases/">All releases</a></nav>\n${Object.entries(months).map(([m, list]) => `<h2>${m}</h2>\n<div class="p-cards">\n${list.map((i) => `<a class="p-card" href="${esc(ours(i.url, ranked))}"><span class="p-kick">${day(i.date)}</span><span>${logo(own(i.url, i.icon))}<h3>${esc(i.name)}</h3><p>${esc(i.text)}</p></span></a>`).join('\n')}\n</div>`).join('\n')}\n</div>`);
}

const latest = (all, items, ranked) => `<h2><a href="/blog/releases/">Latest Flisk releases</a></h2>\n<div class="p-cards">\n${all.filter(worth).slice(0, 6).map((r) => card(r, ranked)).join('\n')}\n</div>\n<h2><a href="/blog/new/">Recently added to Flisk</a></h2>\n<div class="p-cards">\n${items.slice(0, 6).map((i) => `<a class="p-card p-sum" href="${esc(ours(i.url, ranked))}"><span class="p-kick">${day(i.date)}</span><span>${logo(own(i.url, i.icon))}<h3>${esc(i.name)}</h3><p>${esc(i.text)}</p></span></a>`).join('\n')}\n</div>\n`;

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });

function repositories() {
  const ask = (...more) => run('gh', ['api', '--paginate', '-X', 'GET', 'search/repositories', '-f', 'q=org:flisk-sh is:public archived:false', '-f', 'per_page=100', ...more]);
  const repos = ask('--jq', '.items[] | {name, html_url, created_at, description}').trim().split('\n').map((l) => JSON.parse(l));
  const total = Number(ask('--jq', '.total_count').split('\n')[0]);
  if (repos.length < total) throw new Error(`read ${repos.length} of ${total} repositories, so nothing is written`);
  return repos;
}

/** Which of them Ranker has a page for: it answers 200, and sends an unknown one to its form. */
async function onRanker(repos) {
  const has = await Promise.all(repos.map(async (r) => (await fetch(`${RANKER}/flisk-sh/${r.name}`, { redirect: 'manual' })).status === 200 && r.name));
  return new Set(has.filter(Boolean));
}

/** Every release of one repository: its version tags, and the commit titles between each and the one before. */
function releases(repo, scratch) {
  const dir = join(scratch, repo);
  if (!run('git', ['ls-remote', '--tags', `${ORG}/${repo}`]).split('\n').some((l) => VERSION.test(l.split('refs/tags/')[1] ?? ''))) return [];
  run('git', ['clone', '-q', '--bare', '--filter=tree:0', `${ORG}/${repo}`, dir]);
  const tags = run('git', ['tag'], dir).split('\n').filter((t) => VERSION.test(t)).sort(newer).reverse();
  return tags.map((tag, i) => {
    const before = tags[i + 1];
    const subjects = run('git', ['log', '--no-merges', '--format=%s', before ? `${before}..${tag}` : tag], dir).split('\n').filter(Boolean);
    return { repo, tag, date: run('git', ['log', '-1', '--format=%cI', tag], dir).trim(), changes: subjects.map(change).filter(Boolean) };
  });
}

// The catalog is plain YAML of one shape: "- name:" starts an item, its fields follow, indented.
export function catalogued(yaml, repos) {
  const born = new Map(repos.flatMap((r) => [[r.html_url.toLowerCase(), r.created_at], [`https://${r.name}.flisk.si`, r.created_at]]));
  const seen = new Set();
  return yaml.split(/^\s*- name:/m).slice(1).flatMap((block) => {
    const field = (k) => block.match(new RegExp(`^\\s+${k}:\\s*(.+)$`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '');
    const name = block.split('\n')[0].trim().replace(/^["']|["']$/g, '');
    const url = field('url'), text = field('text');
    const date = field('added') ?? born.get(url?.toLowerCase().replace(/\/$/, ''));
    if (!url?.startsWith('https://') || !text || !date || seen.has(url)) return [];
    seen.add(url);
    return [{ name, url, text, date, icon: field('icon') }];
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = process.cwd();
  const repos = repositories();
  const ranked = await onRanker(repos);
  const scratch = mkdtempSync(join(tmpdir(), 'releases-'));
  const all = repos.flatMap((r) => releases(r.name, scratch)).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  rmSync(scratch, { recursive: true, force: true });
  if (all.length < 10) throw new Error(`only ${all.length} releases found, so nothing is written`);
  const items = catalogued(readFileSync(join(root, '_data/catalog.yml'), 'utf8'), repos);
  const made = all.map((r) => releasePage(r, ranked)).filter((p) => write(root, p, p && all.find((r) => `blog/releases/${slug(r)}` === p.path).date.slice(0, 10)));
  for (const [path, html] of [['blog/releases', changelog(all, ranked)], ['blog/new', additions(items, ranked)]]) {
    mkdirSync(join(root, path), { recursive: true });
    writeFileSync(join(root, path, 'index.html'), html);
  }
  writeFileSync(join(root, '_includes/press_latest.html'), latest(all, items, ranked));
  const file = join(root, 'sitemap.xml');
  writeFileSync(file, listed(readFileSync(file, 'utf8'), ['blog/releases', 'blog/new', ...made.filter((p) => !p.noindex).map((p) => p.path)]));
  console.log(`${all.length} releases, ${made.length} new pages, ${items.length} additions`);
}
