// Flisk Press, the fixed lane (docs/adr/0013, 0014): Ranker's numbers in, pages out, no model.
//   node press/build.mjs daily|weekly|all [YYYY-MM-DD]
// A page that exists is left alone, so a rerun changes nothing. weekly also writes one page per topic.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RANKER = 'https://ranker.flisk.si';
export const TOPICS = { agents: 'AI agents', models: 'AI models', code: 'For programmers', web: 'Web and design', apps: 'Apps', play: 'Games and 3D', security: 'Security', learning: 'Learning' };
const LEAST = 5;
const NEW_ENOUGH = 4;

// Braces too: the pages go through Liquid, and a description must never become a tag of it.
export const esc = (s) => String(s).replace(/[&<>"{}]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (x) => x.toLocaleString('en-US');
const topicOf = (r) => TOPICS[(r.kind || '').split('/')[0]] ?? 'More';
const latin = (s) => (s.match(/[\u2E80-\u9FFF\uAC00-\uD7AF\u0400-\u04FF\u0600-\u06FF]/g) ?? []).length === 0;

// Ranker may recommend them; a company blog does not put them forward (press/TASTE.md).
const NOT_OURS = /deep-?fake|face.?swap|hacking agent|penetration testing system/i;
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
const link = (r) => `https://github.com/${esc(r.repo)}`;
const hero = (kicker, title, lead) => `<header class="p-wrap p-hero"><p class="p-kick">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="p-lead">${esc(lead)}</p></header>`;
const card = (r, i) => `<a class="p-card" href="${link(r)}" rel="noopener"><span class="p-who">${face(r.repo)}${owner(r.repo)}</span><span><h3>${name(r.repo)}</h3>${said(r.tagline, i === 0 ? 190 : 100)}</span><span class="p-g">+${num(r.gain)}</span></a>`;
const rows = (list, from = 0) => { const top = list[from]?.gain; return list.length > from ? `<div class="p-list">\n${list.slice(from).map((r, i) => `<a class="p-r" href="${link(r)}" rel="noopener"><span class="p-no">${from + i + 1}</span>${face(r.repo)}<span><h3><small>${owner(r.repo)}/</small><wbr>${name(r.repo)}</h3>${said(r.tagline)}</span><span class="p-bar"><i style="width:${Math.max(12, Math.round((r.gain / top) * 110))}px"></i><span class="p-g">+${num(r.gain)}</span></span></a>`).join('\n')}\n</div>` : ''; };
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

/** One address per topic, written again each week. */
export function topic(key, list, date, before = []) {
  const top = list.filter((r) => (r.kind || '').split('/')[0] === key).slice(0, 10);
  if (top.length < LEAST) return null;
  const label = TOPICS[key];
  const title = `${label}: the repos rising this week`;
  const description = `${label} on Flisk Ranker in the week to ${date}: ${top[0].repo} leads with ${num(top[0].gain)} new stars.`;
  const fresh = top.filter((r) => !before.includes(r.repo)).length;
  return {
    path: `blog/topics/${key}`, kind: 'topic', title, description, noindex: before.length > 0 && fresh < LEAST, repos: top.map((r) => r.repo), replace: true,
    body: `${hero(`week to ${date} · topic`, title, description)}\n<div class="p-wrap">\n${board(top)}\n</div>\n${source(date, 'in seven days')}`,
  };
}

const front = (p, date) => ['---', 'layout: press', `kind: ${p.kind}`, `title: ${JSON.stringify(p.title)}`, `description: ${JSON.stringify(p.description)}`, `date: ${date}`, `noindex: ${p.noindex}`, `repos: ${JSON.stringify(p.repos)}`, '---', ''].join('\n');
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

const lastDaily = (root, date) => {
  const dir = join(root, 'blog');
  const prev = existsSync(dir) ? readdirSync(dir).filter((d) => /^daily-\d{4}-\d\d-\d\d$/.test(d) && d < `daily-${date}`).sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).at(-1) : undefined;
  return prev ? reposOf(join(dir, prev, 'index.html')) : [];
};

// Tries three times, but not where the answer is a plain no (4xx).
async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(new URL(path, RANKER), { signal: AbortSignal.timeout(30000) }).catch((e) => e);
    if (res.ok) return res.json();
    if (attempt === 3 || (res.status >= 400 && res.status < 500)) throw new Error(`${path}: ${res.status ?? res.message}`);
    await new Promise((r) => setTimeout(r, attempt * 5000));
  }
}

/** Ranker's rows with a description and a topic, only the repos Ranker marks recommended. */
async function ranked(period, want) {
  const kinds = new Map((await get('/api/repos')).map((r) => [r.repo.toLowerCase(), r.kind]));
  const out = [];
  for (const row of await get(`/api/trending?period=${period}`)) {
    const hit = (await get(`/api/lookup?q=${encodeURIComponent(row.repo)}`)).matches.find((m) => m.repo.toLowerCase() === row.repo.toLowerCase());
    if (!hit) console.warn(`not found in the lookup, left out: ${row.repo}`);
    if (hit?.gate === 'recommended' && row.gain > 0 && fit(hit.tagline)) out.push({ repo: row.repo, gain: row.gain, tagline: hit.tagline, kind: kinds.get(row.repo.toLowerCase()) ?? '' });
    if (out.length >= want) break;
  }
  return out;
}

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
  if (what !== 'weekly') add(daily(await ranked('daily', 10), date, lastDaily(root, date), await voto(get)));
  if (what !== 'daily') {
    const list = await ranked('weekly', 100);
    add(weekly(list, date));
    for (const key of Object.keys(TOPICS)) {
      const page = topic(key, list, date, reposOf(join(root, 'blog/topics', key, 'index.html')));
      if (page) add(page);
      else if (retire(root, `blog/topics/${key}`)) hidden.push(`blog/topics/${key}`);
    }
  }
  const file = join(root, 'sitemap.xml');
  const map = readFileSync(file, 'utf8').split('\n').filter((l) => !hidden.some((path) => l.includes(`<loc>https://flisk.si/${path}/</loc>`))).join('\n');
  writeFileSync(file, listed(map, search));
  console.log(made.length ? `made ${made.join(', ')}` : 'nothing new');
}
