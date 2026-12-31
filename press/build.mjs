// Flisk Press, the fixed lane (docs/adr/0013, 0014): Ranker's numbers in, pages out, no model.
//   node press/build.mjs daily|weekly|trends|all [YYYY-MM-DD]
// daily also makes the pages of games, videos and websites from Ranker's scanner (docs/adr/0015).
// A dated page is written once. Trend pages, the front and (weekly) the topic shelves are written again.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RANKER = 'https://ranker.flisk.si';
export const TOPICS = { agents: 'AI agents', models: 'AI models', code: 'For programmers', web: 'Web and design', apps: 'Apps', play: 'Games and 3D', security: 'Security', learning: 'Learning' };
const SUBS = {
  'agents/skills': 'Agent skills', 'agents/mcp': 'MCP servers and tools', 'agents/building': 'Agent frameworks', 'agents/coding': 'Coding agents', 'agents/memory': 'Agent memory',
  'code/servers': 'Servers', 'code/terminal': 'Terminal tools', 'code/libraries': 'Libraries', 'code/languages': 'Programming languages', 'code/databases': 'Databases', 'code/git': 'Git tools',
  'apps/desktop': 'Desktop apps', 'apps/phone': 'Phone apps', 'apps/media': 'Media apps', 'apps/work': 'Apps for work', 'apps/things': 'Apps for things', 'apps/money': 'Money apps',
  'models/chat': 'Chat models', 'models/running': 'Running models', 'models/training': 'Training models', 'models/speech': 'Speech models', 'models/pictures': 'Picture models', 'models/search': 'Search models',
  'web/look': 'Design and interface kits', 'web/browsers': 'Browsers', 'web/sites': 'Website builders', 'learning/courses': 'Courses', 'learning/lists': 'Curated lists', 'learning/data': 'Datasets',
  'play/games': 'Open-source games', 'play/three': '3D projects', 'play/engines': 'Game engines', 'security/privacy': 'Privacy tools', 'security/defence': 'Defence tools', 'security/testing': 'Security testing',
};
const PERIODS = { today: ['daily', 'today'], week: ['weekly', 'this week'], month: ['monthly', 'this month'], year: ['yearly', 'this year'] };
const LEAST = 5;
const NEW_ENOUGH = 4;

// Braces too: the pages go through Liquid, and a description must never become a tag of it.
export const esc = (s) => String(s).replace(/[&<>"{}]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (x) => x.toLocaleString('en-US');
const topicOf = (r) => TOPICS[(r.kind || '').split('/')[0]] ?? 'More';
const latin = (s) => (s.match(/[\u2E80-\u9FFF\uAC00-\uD7AF\u0400-\u04FF\u0600-\u06FF]/g) ?? []).length === 0;

// Ranker may recommend them; a company blog does not put them forward (press/TASTE.md).
const NOT_OURS = /deep-?fake|face.?swap|hacking.?(agent|tool)|penetration.?test|pentest|hentai|porn|adult content|nsfw/i;
export const fit = (tagline) => !NOT_OURS.test(String(tagline ?? ''));

/** A project's own words, fit for an English page: the English part, cut at a word, never ending on a comma. */
export function words(tagline, max = 140) {
  const s = String(tagline ?? '').split(/\s*[·|]\s*|(?<=。)/).filter(latin).join(' · ').trim();
  if (s.length <= max) return s;
  const space = s.lastIndexOf(' ', max);
  return `${s.slice(0, space > max * 0.6 ? space : max).replace(/[\s,;:.(\-—]+$/, '')}…`;
}

const said = (tagline, max) => { const s = words(tagline, max); return s ? `<p>${esc(s)}</p>` : ''; };

// A name breaks after - _ . or before a capital, never inside a word.
const name = (repo) => esc(repo.split('/')[1]).replace(/([-_.])/g, '$1<wbr>').replace(/([a-z])(?=[A-Z])/g, '$1<wbr>');
const owner = (repo) => esc(repo.split('/')[0]);
const face = (repo) => `<img class="p-face" src="https://avatars.githubusercontent.com/${owner(repo)}?s=80" alt="" width="32" height="32" loading="lazy">`;
// A reader stays with us: a repo opens on Ranker, and GitHub is one step from there.
const link = (r) => `${RANKER}/${esc(r.repo)}`;
const art = (key, cls = 'p-art') => `<img class="${cls}" src="/assets/press/art/${key}.svg" alt="" width="480" height="320">`;
const hero = (kicker, title, lead, drawing = 'rising') => `<header class="p-wrap p-hero"><div><p class="p-kick">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="p-lead">${esc(lead)}</p></div>${art(drawing)}</header>`;
// New stars for a rising list, all stars for a list of the biggest.
const value = (r) => r.gain ?? r.stars;
const shown = (r) => (r.gain === undefined ? `★ ${num(r.stars)}` : `+${num(r.gain)}`);
const card = (r, i) => `<a class="p-card" href="${link(r)}" rel="noopener"><span class="p-who">${face(r.repo)}${owner(r.repo)}</span><span><h3>${name(r.repo)}</h3>${said(r.tagline, i === 0 ? 190 : 100)}</span><span class="p-g">${shown(r)}</span></a>`;
const rows = (list, from = 0) => { const top = list[from] && value(list[from]); return list.length > from ? `<div class="p-list">\n${list.slice(from).map((r, i) => `<a class="p-r" href="${link(r)}" rel="noopener"><span class="p-no">${from + i + 1}</span>${face(r.repo)}<span><h3><small>${owner(r.repo)}/</small><wbr>${name(r.repo)}</h3>${said(r.tagline)}</span><span class="p-bar"><i style="width:${Math.max(12, Math.round((value(r) / top) * 110))}px"></i><span class="p-g">${shown(r)}</span></span></a>`).join('\n')}\n</div>` : ''; };
const board = (top) => `<div class="p-cards p-top">\n${top.slice(0, 5).map(card).join('\n')}\n</div>\n${rows(top, 5)}`;
const source = (date, span) => `<p class="p-wrap p-note">Only repos that <a href="${RANKER}">Flisk Ranker</a> recommends, not all of GitHub; face swap, deepfake and hacking tools are left out. New stars ${span}, counted on ${date}. Descriptions are the projects' own words. A fixed template made this page from the numbers, without AI.</p>`;

const VOTO = 'https://voto.flisk.si';
const product = (p) => `<a class="p-card p-sum" href="${VOTO}/listings/${esc(p.id)}"><span class="p-kick">${esc(p.kicker)}</span><span><h3>${esc(p.name)}</h3>${said(p.tagline, 110)}</span></a>`;
/** What VOTO, our launch board, has: yesterday's winners, then what launches today. Nothing there, no band. */
const launches = (list) => (list.length ? `<h2>On <a href="${VOTO}">VOTO</a>, where products launch</h2>\n<div class="p-cards">\n${list.map(product).join('\n')}\n</div>` : '');

export function daily(list, date, before = [], voto = []) {
  const top = list.slice(0, 10);
  if (top.length < LEAST) return null;
  const fresh = top.filter((r) => !before.includes(r.repo)).length;
  const title = `Rising today: ${top[0].repo.split('/')[1]}, ${top[1].repo.split('/')[1]} and ${top.length - 2} more`;
  const description = `The ${top.length} recommended repos on Flisk Ranker that gained the most stars on ${date}, led by ${top[0].repo} with ${num(top[0].gain)}.`;
  return {
    path: `blog/daily-${date}`, kind: 'daily', title, description, noindex: before.length > 0 && fresh < NEW_ENOUGH, repos: top.map((r) => r.repo),
    body: `${hero(`${date} · daily`, title, description)}\n<div class="p-wrap">\n${board(top)}\n${launches(voto)}\n</div>\n${source(date, 'that day')}`,
  };
}

export function weekly(list, date) {
  const top = list.slice(0, 10);
  if (top.length < LEAST) return null;
  // Counted over every repo that was looked at, not only the ten shown: ten say too little about a topic.
  const by = Object.entries(list.reduce((a, r) => ({ ...a, [topicOf(r)]: (a[topicOf(r)] ?? 0) + r.gain }), {})).filter(([t]) => t !== 'More').sort((a, b) => b[1] - a[1]);
  const title = `The week on GitHub to ${date}`;
  const description = `${top[0].repo} gained the most stars among the repos Flisk Ranker recommends, ${num(top[0].gain)}.${by.length ? ` ${by[0][0]} was the busiest topic of the ${list.length} counted.` : ''}`;
  return {
    path: `blog/week-${date}`, kind: 'weekly', title, description, noindex: false, repos: top.map((r) => r.repo),
    body: `${hero(`${date} · weekly`, title, description)}\n<div class="p-wrap">\n${board(top)}${by.length ? `\n<h2>Where the stars went, across ${list.length} repos</h2>\n<div class="p-cards">${by.slice(0, 3).map(([t, g]) => `<div class="p-card p-sum"><span class="p-kick">${esc(t)}</span><b>+${num(g)}</b></div>`).join('')}</div>` : ''}\n</div>\n${source(date, 'in seven days')}`,
  };
}

/** Rising over a day, a week, a month and a year: one address each, written again every day. */
export function trend(key, list, date) {
  const top = list.slice(0, 50);
  if (top.length < LEAST) return null;
  const [, when] = PERIODS[key];
  const title = `Trending ${when}: ${top.length} open-source repos`;
  const description = `${top[0].repo} leads ${when} with ${num(top[0].gain)} new stars. ${top.length} recommended repos from Flisk Ranker, counted on ${date}.`;
  return {
    path: `blog/trending/${key}`, kind: 'trend', title, description, noindex: false, repos: top.map((r) => r.repo), replace: true,
    body: `${hero(`${date} · trending`, title, description)}\n<div class="p-wrap">\n${periods(key)}\n${board(top)}\n</div>\n${source(date, when)}`,
  };
}

const periods = (on) => `<nav class="p-chips" aria-label="Period">${Object.entries(PERIODS).map(([k, [, when]]) => `<a class="p-chip${k === on ? ' p-on' : ''}" href="/blog/trending/${k}/">${when}</a>`).join('')}</nav>`;
const chips = (keys) => `<nav class="p-chips" aria-label="Subtopics">${keys.map((k) => `<a class="p-chip" href="/blog/topics/${k}/">${SUBS[k]}</a>`).join('')}</nav>`;

/** The most starred of a topic or a subtopic, with what rose this week on top. */
export function shelf(key, all, rising, date) {
  const [main, sub] = key.split('/');
  const mine = (r) => (sub ? r.kind === key : (r.kind || '').split('/')[0] === main);
  const every = all.filter(mine).sort((a, b) => b.stars - a.stars);
  const top = every.slice(0, 40);
  if (top.length < LEAST) return null;
  const up = rising.filter(mine).slice(0, 5);
  const label = sub ? SUBS[key] : TOPICS[main];
  const many = every.length > top.length ? `the ${top.length} most starred of ${num(every.length)}` : `${top.length} open-source`;
  const title = `${label}: ${many} projects`;
  const description = `${label} on Flisk Ranker: ${top[0].repo} has the most stars, ${num(top[0].stars)}. ${num(every.length)} recommended projects, counted on ${date}.`;
  const kids = Object.keys(SUBS).filter((k) => k.startsWith(`${main}/`) && k !== key && all.filter((r) => r.kind === k).length >= LEAST);
  return {
    path: `blog/topics/${key}`, kind: sub ? 'shelf' : 'topic', title, description, noindex: false, repos: top.slice(0, 20).map((r) => r.repo), replace: true,
    body: `${hero(`${date} · ${sub ? TOPICS[main] : 'topic'}`, title, description, main)}\n<div class="p-wrap">\n${chips(kids)}${up.length ? `\n<h2>Rising this week</h2>\n<div class="p-cards">\n${up.map((r, i) => card(r, i + 1)).join('\n')}\n</div>` : ''}\n<h2>The most starred</h2>\n${board(top.map(({ gain, ...r }) => r))}\n</div>\n<p class="p-wrap p-note">Only repos that <a href="${RANKER}">Flisk Ranker</a> recommends; face swap, deepfake and hacking tools are left out. Stars counted on ${date}. Descriptions are the projects' own words. Made by a fixed template, without AI.</p>`,
  };
}

/** Ranker's daily scans beside the repos (docs/adr/0015): what they are called, and the two lists each holds. */
export const SCANS = {
  games: { art: 'play', label: 'Games', title: 'Games to try today', lists: ['New on Steam and climbing its chart', 'Made for the browser, shown on Hacker News'], site: ['games.flisk.si', 'Play browser games on Flisk Games'], from: 'Steam\'s charts and "Show HN" posts on Hacker News' },
  videos: { art: 'rising', label: 'Videos', title: 'Videos worth watching today', lists: ['Voted up on Hacker News', 'New conference talks'], site: ['videos.flisk.si/trending', 'More on Flisk Videos'], from: 'Hacker News and media.ccc.de' },
  websites: { art: 'web', label: 'Websites', title: 'New websites worth opening', lists: ['Their makers say an AI model made them', 'Voted very high on Hacker News'], site: ['websites.flisk.si', 'All the sites on Flisk Websites'], from: '"Show HN" posts on Hacker News, and Bluesky' },
};
const https = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u ?? '') ? esc(u) : '');
const facts = (x) => (x.made ? `The maker says: ${x.made}` : x.players ? `${num(x.players)} playing at once` : x.points ? `${num(x.points)} points on Hacker News` : x.views ? `${num(x.views)} views` : x.by || '');
const find = (x) => `<a class="p-card p-find" href="${https(x.url)}" rel="noopener nofollow">${https(x.image) ? `<img class="p-shot" src="${https(x.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span><h3>${esc(x.title)}</h3>${said(x.about, 120)}</span><span class="p-who">${esc(facts(x))}</span></a>`;

export function scan(kind, answer, date, before = []) {
  const s = SCANS[kind];
  const clean = (list, max) => (list ?? []).map((x) => ({ ...x, title: String(x.title ?? '').replace(/\[(video|audio)\]$/i, '').trim() })).filter((x) => x.title && https(x.url) && fit(`${x.title} ${x.about}`)).slice(0, max);
  const [items, more] = [clean(answer?.items, 24), clean(answer?.more, 12)];
  const all = [...items, ...more];
  if (all.length < LEAST) return null;
  const urls = all.map((x) => x.url);
  const title = `${s.title}: ${all[0].title}`.slice(0, 90);
  const description = `${all.length} ${kind} found by Flisk Ranker on ${date}, starting with ${all[0].title} and ${all[1].title}.`;
  const block = (name, list) => (list.length ? `\n<h2>${name}</h2>\n<div class="p-cards">\n${list.map(find).join('\n')}\n</div>` : '');
  return {
    path: `blog/${kind}-${date}`, kind, scan: true, title, description, noindex: before.length > 0 && urls.filter((u) => !before.includes(u)).length < NEW_ENOUGH, repos: urls,
    body: `${hero(`${date} · ${s.label.toLowerCase()}`, title, description, s.art)}\n<div class="p-wrap">\n<p><a class="p-chip" href="https://${s.site[0]}">${s.site[1]}</a></p>${block(s.lists[0], items)}${block(s.lists[1], more)}\n</div>\n<p class="p-wrap p-note">Found by <a href="${RANKER}">Flisk Ranker</a> in ${esc(s.from)}. Nobody here has tried them all. Names and descriptions are their makers' words. A fixed template made this page, without AI.</p>`,
  };
}

/** The front of the blog: every list with its leaders, every topic with its drawing, and the dated issues. */
export function cover(trends, all, date) {
  const block = (key) => { const list = trends[key] ?? []; const [, when] = PERIODS[key]; return list.length >= LEAST ? `<h2><a href="/blog/trending/${key}/">Trending ${when}</a></h2>\n<div class="p-cards">\n${list.slice(0, 6).map((r, i) => card(r, i + 1)).join('\n')}\n</div>` : ''; };
  const count = (main) => all.filter((r) => (r.kind || '').split('/')[0] === main).length;
  const tiles = Object.entries(TOPICS).filter(([k]) => count(k) >= LEAST).map(([k, label]) => `<div class="p-card p-tile">${art(k, 'p-thumb')}<span><h3><a href="/blog/topics/${k}/">${label}</a></h3><p>${num(count(k))} projects</p></span>${chips(Object.keys(SUBS).filter((s) => s.startsWith(`${k}/`) && all.filter((r) => r.kind === s).length >= LEAST))}</div>`);
  return `---
layout: press
title: "Trending open source, every day"
description: "What is rising on GitHub today, this week, this month and this year, by topic, counted by Flisk Ranker."
---
{% assign issues = site.pages | where: "layout", "press" | where_exp: "p", "p.kind != 'trend'" | where_exp: "p", "p.kind != 'topic'" | where_exp: "p", "p.kind != 'shelf'" | where_exp: "p", "p.repos" | sort: "date" | reverse %}
${hero(`${date} · Flisk blog`, 'Trending open source, every day', `${num(all.length)} recommended projects from Flisk Ranker, sorted by what is rising now and by topic.`)}
{% assign today = issues | where_exp: "p", "p.scan" %}
<div class="p-wrap">
{% if today.size > 0 %}<h2>New today: games, videos and websites</h2>
<div class="p-cards">
{% for p in today limit: 3 %}<a class="p-card p-tile" href="{{ p.url }}"><img class="p-thumb" src="/assets/press/art/{% if p.kind == 'games' %}play{% elsif p.kind == 'videos' %}rising{% else %}web{% endif %}.svg" alt="" width="480" height="320"><span class="p-kick">{{ p.kind }} · {{ p.date | date: "%-d %B %Y" }}</span><span><h3>{{ p.title | escape }}</h3><p>{{ p.description | escape }}</p></span></a>
{% endfor %}</div>{% endif %}
${periods('')}
{% include press_latest.html %}
${['today', 'week', 'month', 'year'].map(block).filter(Boolean).join('\n')}
<h2>Every topic</h2>
<div class="p-cards">
${tiles.join('\n')}
</div>
<h2>Daily and weekly issues</h2>
<div class="p-cards">
{% for p in issues limit: 30 %}<a class="p-card" href="{{ p.url }}"><span class="p-kick">{{ p.kind }} · {{ p.date | date: "%-d %B %Y" }}</span><span><h3>{{ p.title | escape }}</h3><p>{{ p.description | escape }}</p></span></a>
{% endfor %}</div>
</div>
<p class="p-wrap p-note">Counted by <a href="${RANKER}">Flisk Ranker</a>. Software updates of our own products are on <a href="https://updates.flisk.si">updates.flisk.si</a>.</p>
`;
}

const front = (p, date) => ['---', 'layout: press', `kind: ${p.kind}`, `title: ${JSON.stringify(p.title)}`, `description: ${JSON.stringify(p.description)}`, `date: ${date}`, `noindex: ${p.noindex}`, ...(p.scan ? ['scan: true'] : []), ...(p.repos ? [`repos: ${JSON.stringify(p.repos)}`] : []), '---', ''].join('\n');
// sitemap.xml is one plain list: GEL rewrites it and keeps this site's own lines (flisk-sh/gel ADR 0066). So a page is a line,
// added after the last page of this site, and a page kept out of search is not one.
export function listed(map, paths) {
  const lines = map.split('\n');
  for (const path of paths) {
    const line = `  <url><loc>https://flisk.si/${path}/</loc></url>`;
    if (lines.includes(line)) continue;
    const after = lines.findLastIndex((l) => l.includes('<loc>https://flisk.si/'));
    lines.splice(after < 0 ? lines.indexOf('</urlset>') : after + 1, 0, line);
  }
  return lines.join('\n');
}

const reposOf = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').match(/^repos: (.*)$/m)?.[1] ?? '[]') : []);

export function write(root, page, date) {
  if (!page) return false;
  const file = join(root, page.path, 'index.html');
  if (existsSync(file) && (!page.replace || readFileSync(file, 'utf8').includes(`\ndate: ${date}\n`))) return false;
  mkdirSync(join(root, page.path), { recursive: true });
  writeFileSync(file, `${front(page, date)}${page.body}\n`);
  return true;
}

/** A topic with too few repos this week keeps its old page, out of search: it no longer says what rises now. */
export function retire(root, path) {
  const file = join(root, path, 'index.html');
  if (!existsSync(file)) return false;
  writeFileSync(file, readFileSync(file, 'utf8').replace('\nnoindex: false\n', '\nnoindex: true\n'));
  return true;
}

const lastOf = (root, kind, date) => {
  const dir = join(root, 'blog');
  const prev = existsSync(dir) ? readdirSync(dir).filter((d) => d.startsWith(`${kind}-`) && /^[a-z]+-\d{4}-\d\d-\d\d$/.test(d) && d < `${kind}-${date}`).sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).at(-1) : undefined;
  return prev ? reposOf(join(dir, prev, 'index.html')) : [];
};

// Tries three times, but not where the answer is a plain no (4xx).
async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(new URL(path, RANKER), { signal: AbortSignal.timeout(30000) }).catch((e) => e);
    if (res.ok) return res.json();
    if (attempt === 3 || (res.status >= 400 && res.status < 500 && res.status !== 429)) throw new Error(`${path}: ${res.status ?? res.message}`);
    await new Promise((r) => setTimeout(r, attempt * 5000));
  }
}

/** Every repo Ranker marks recommended, with its words, stars and topic. About 3,300 lookups, eight at a time. */
async function catalogue(extra) {
  const kinds = new Map((await get('/api/repos')).map((r) => [r.repo.toLowerCase(), r]));
  const queue = [...new Set([...[...kinds.values()].filter((r) => r.kind).map((r) => r.repo), ...extra])];
  const found = new Map();
  let failed = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let repo = queue.pop(); repo; repo = queue.pop()) {
      const answer = await get(`/api/lookup?q=${encodeURIComponent(repo)}`).catch((e) => { failed++; console.warn(e.message); return { matches: [] }; });
      const hit = answer.matches.find((m) => m.repo.toLowerCase() === repo.toLowerCase());
      if (hit?.gate === 'recommended' && fit(`${hit.repo} ${hit.tagline}`)) found.set(repo.toLowerCase(), { repo: hit.repo, stars: hit.stars, tagline: hit.tagline, kind: kinds.get(repo.toLowerCase())?.kind ?? '' });
    }
  }));
  // A half answer from Ranker must not empty the blog.
  if (failed > 60 || found.size < 500) throw new Error(`Ranker answered too little: ${found.size} recommended, ${failed} lookups failed`);
  return found;
}

/** A trending answer, kept to the recommended repos, with their words. */
const ranked = (rows, found) => rows.flatMap((row) => { const hit = found.get(row.repo.toLowerCase()); return hit && row.gain > 0 ? [{ ...hit, gain: row.gain }] : []; });

const UUID = /^[0-9a-f-]{36}$/;
/** VOTO's public API: yesterday's winners once its day is over, and today's board. A day with neither, or VOTO down, is no launches. */
export async function voto(read, now = new Date()) {
  const day = (back) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(now.getTime() - back * 86400000));
  const ask = (path) => read(`${VOTO}/api/v1/days/${path}`).catch((e) => { console.warn(`VOTO ${path}: ${e.message}`); return null; });
  // A page stays for years, so a label says the day and never "today".
  const said = (d) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  const [won, today] = [await ask(`${day(1)}/results`), await ask('today/board')];
  const shown = [
    ...(won?.items ?? []).slice(0, 3).map((i) => ({ ...i.launch, kicker: `No. ${Number(i.rank)} on ${said(day(1))}` })),
    ...(today?.launches ?? []).slice(0, 6).map((l) => ({ ...l, kicker: `Launching ${said(today?.day ?? day(0))}` })),
  ];
  return shown.filter((l) => UUID.test(l.listing_id) && l.name && fit(`${l.name} ${l.tagline}`)).map((l) => ({ id: l.listing_id, name: l.name, tagline: l.tagline, kicker: l.kicker }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [what = 'daily', date = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
  const root = process.cwd();
  // Ranker answers with today's numbers only, so another day would be published under a false date.
  if (date !== new Date().toISOString().slice(0, 10)) throw new Error(`only today can be made, not ${date}`);
  const made = [], search = [], hidden = [];
  const add = (page) => { if (write(root, page, date)) { made.push(page.path); (page.noindex ? hidden : search).push(page.path); } };
  const rows = {};
  for (const [key, [period]] of Object.entries(PERIODS)) rows[key] = await get(`/api/trending?period=${period}`);
  const found = await catalogue(Object.values(rows).flat().map((r) => r.repo));
  const trends = Object.fromEntries(Object.entries(rows).map(([key, list]) => [key, ranked(list, found)]));
  const all = [...found.values()];
  if (what === 'daily' || what === 'all') add(daily(trends.today, date, lastOf(root, 'daily', date), await voto(get)));
  // A scan that did not arrive is no page of its own; the rest of the day still goes out.
  if (what === 'daily' || what === 'all') {
    for (const kind of Object.keys(SCANS)) add(scan(kind, await get(`/api/v1/${kind}`).catch((e) => { console.warn(e.message); return null; }), date, lastOf(root, kind, date)));
  }
  if (what === 'weekly' || what === 'all') add(weekly(trends.week, date));
  for (const key of Object.keys(PERIODS)) {
    const page = trend(key, trends[key], date);
    if (page) add(page);
    else if (retire(root, `blog/trending/${key}`)) hidden.push(`blog/trending/${key}`);
  }
  for (const key of [...Object.keys(TOPICS), ...Object.keys(SUBS)]) {
    // A catalogue that barely changes is written once a week, not every morning.
    if (what === 'daily' && existsSync(join(root, 'blog/topics', key, 'index.html'))) continue;
    const page = shelf(key, all, trends.week, date);
    if (page) add(page);
    else if (retire(root, `blog/topics/${key}`)) hidden.push(`blog/topics/${key}`);
  }
  mkdirSync(join(root, 'blog'), { recursive: true });
  writeFileSync(join(root, 'blog/index.html'), cover(trends, all, date));
  const file = join(root, 'sitemap.xml');
  const map = readFileSync(file, 'utf8').split('\n').filter((l) => !hidden.some((path) => l.includes(`<loc>https://flisk.si/${path}/</loc>`))).join('\n');
  writeFileSync(file, listed(map, search));
  console.log(made.length ? `made ${made.length} pages: ${made.join(', ')}` : 'nothing new');
}
