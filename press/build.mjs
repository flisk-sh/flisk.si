// Flisk Press, the fixed lane (docs/adr/0013, 0014): Ranker's numbers in, pages out, no model.
//   node press/build.mjs daily|weekly|all [YYYY-MM-DD]
// A page that exists is left alone, so a rerun changes nothing. weekly also writes one page per topic.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RANKER = 'https://ranker.flisk.si';
export const TOPICS = { agents: 'AI agents', models: 'AI models', code: 'For programmers', web: 'Web and design', apps: 'Apps', play: 'Games and 3D', security: 'Security', learning: 'Learning' };
const COLORS = ['#FFD766', '#8FB8FF', '#93DB9C', '#FFA6C9', '#C9B1FF', '#7FDCC4', '#FFB07A', '#7FDCEB'];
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

// A name breaks after the slash or a hyphen, never inside a word.
const name = (repo) => { const [owner, ...rest] = repo.split('/'); return `<small>${esc(owner)}/</small><wbr>${esc(rest.join('/')).replace(/-/g, '-<wbr>')}`; };
const link = (r) => `https://github.com/${esc(r.repo)}`;
const hero = (color, kicker, title, lead) => `<header class="band ink" style="--c:${color}"><p class="kick">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></header>`;
const tile = (r, i, cls) => `<a class="tile ${cls}" style="--c:${COLORS[i % COLORS.length]}" href="${link(r)}" rel="noopener"><span class="kick">${i + 1} · ${esc(topicOf(r))}</span><span><b>+${num(r.gain)}</b><h3>${name(r.repo)}</h3></span>${said(r.tagline, cls === 'xl' ? 190 : 110)}</a>`;
const rows = (list) => { const top = list[0].gain; return list.map((r, i) => `<a class="row" href="${link(r)}" rel="noopener"><span class="no">${i + 1}</span><span><h3>${name(r.repo)}</h3>${said(r.tagline)}</span><span class="bar" style="--c:${COLORS[i % COLORS.length]};width:${Math.max(30, Math.round((r.gain / top) * 100))}%">+${num(r.gain)}</span></a>`).join('\n'); };
const source = (date, span) => `<p class="band note">Only repos that <a href="${RANKER}">Flisk Ranker</a> recommends, not all of GitHub; face swap, deepfake and hacking tools are left out. New stars ${span}, counted on ${date}. Descriptions are the projects' own words. A fixed template made this page from the numbers, without AI.</p>`;

export function daily(list, date, before = []) {
  const top = list.slice(0, 10);
  if (top.length < LEAST) return null;
  const fresh = top.filter((r) => !before.includes(r.repo)).length;
  const title = `Rising today: ${top[0].repo.split('/')[1]}, ${top[1].repo.split('/')[1]} and ${top.length - 2} more`;
  const description = `The ${top.length} recommended repos on Flisk Ranker that gained the most stars on ${date}, led by ${top[0].repo} with ${num(top[0].gain)}.`;
  return {
    path: `blog/daily-${date}`, kind: 'daily', title, description, noindex: before.length > 0 && fresh < NEW_ENOUGH, repos: top.map((r) => r.repo),
    body: `${hero(COLORS[0], `Flisk daily · ${date}`, title, description)}\n<div class="band"><div class="grid">\n${top.map((r, i) => tile(r, i, i === 0 ? 'xl' : i === 9 ? 'full' : '')).join('\n')}\n</div></div>\n${source(date, 'that day')}`,
  };
}

export function weekly(list, date) {
  const top = list.slice(0, 10);
  if (top.length < LEAST) return null;
  // Counted over every repo that was looked at, not only the ten shown: ten say too little about a topic.
  const by = Object.entries(list.reduce((a, r) => ({ ...a, [topicOf(r)]: (a[topicOf(r)] ?? 0) + r.gain }), {})).filter(([t]) => t !== 'More').sort((a, b) => b[1] - a[1]);
  const title = `The week on GitHub to ${date}`;
  const description = `${top[0].repo} gained the most stars among the repos Flisk Ranker recommends, ${num(top[0].gain)}. ${by[0][0]} was the busiest topic of the ${list.length} counted.`;
  return {
    path: `blog/week-${date}`, kind: 'weekly', title, description, noindex: false, repos: top.map((r) => r.repo),
    body: `${hero(COLORS[1], 'Flisk weekly', title, description)}\n<div class="band"><h2>The ${top.length} that rose most</h2>\n${rows(top)}\n</div>\n<div class="band ink" style="--c:${COLORS[2]}"><h2>Where the stars went, across ${list.length} repos</h2><div class="grid">${by.slice(0, 3).map(([t, g]) => `<div class="tile sum" style="--c:#fff"><span class="kick">${esc(t)}</span><b>+${num(g)}</b></div>`).join('')}</div></div>\n${source(date, 'in seven days')}`,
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
    body: `${hero(COLORS[(Object.keys(TOPICS).indexOf(key) + 2) % COLORS.length], `Flisk topics · week to ${date}`, title, description)}\n<div class="band">\n${rows(top)}\n</div>\n${source(date, 'in seven days')}`,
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

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${RANKER}${path}`, { signal: AbortSignal.timeout(30000) }).catch((e) => e);
    if (res.ok) return res.json();
    if (attempt === 3) throw new Error(`${path}: ${res.status ?? res.message}`);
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [what = 'daily', date = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
  const root = process.cwd();
  // Ranker answers with today's numbers only, so another day would be published under a false date.
  if (date !== new Date().toISOString().slice(0, 10)) throw new Error(`only today can be made, not ${date}`);
  const made = [], search = [], hidden = [];
  const add = (page) => { if (write(root, page, date)) { made.push(page.path); (page.noindex ? hidden : search).push(page.path); } };
  if (what !== 'weekly') add(daily(await ranked('daily', 10), date, lastDaily(root, date)));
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
