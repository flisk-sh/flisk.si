// Sample of the fixed templates of ADR 0014: data in, pages out, no model. `node render.mjs` reads sample.json and writes out/*.html.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('sample.json', import.meta.url)));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n = (x) => x.toLocaleString('en-US');
const code = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const url = (r) => `https://github.com/${esc(r.repo)}`;
const COLORS = ['#FFD766', '#8FB8FF', '#93DB9C', '#FFA6C9', '#C9B1FF', '#7FDCC4', '#FFB07A', '#7FDCEB'];
const TOPICS = { agents: 'AI agents', models: 'AI models', code: 'For programmers', web: 'Web and design', apps: 'Apps', play: 'Games and 3D', security: 'Security', learn: 'Learning' };
const topic = (r) => TOPICS[r.kind.split('/')[0]] ?? 'More';
// Cuts at a word; text with no space near the limit, such as Chinese, is cut at the limit.
const short = (s, max = 140) => (s.length <= max ? s : `${s.slice(0, s.lastIndexOf(' ', max) > max * 0.6 ? s.lastIndexOf(' ', max) : max)}…`);

const CSS = `
*{box-sizing:border-box;margin:0}body{font:18px/1.5 "Flisk Sans",Inter,system-ui,sans-serif;background:#0b0d11;color:#fff}a{color:inherit;text-decoration:none}
.band{padding:72px max(28px,calc((100% - 1120px)/2))}.ink{color:#14100a;background:var(--c)}
.kick{font:500 13px/1 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
h1{font-size:clamp(46px,7.4vw,104px);line-height:.95;letter-spacing:-.045em;margin:18px 0 22px;text-wrap:balance}h2{font-size:44px;line-height:1.05;letter-spacing:-.03em;margin-bottom:28px}
.lead{font-size:23px;max-width:34em;opacity:.9}
.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:14px;grid-auto-flow:dense}
.tile{background:var(--c);color:#14100a;border-radius:22px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;min-height:230px;grid-column:span 2}
.tile.xl{grid-column:span 4;grid-row:span 2}.tile.wide{grid-column:span 6;min-height:170px}
.tile b{font-size:52px;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}.tile.xl b{font-size:128px}
.tile h3{font-size:22px;line-height:1.15;overflow-wrap:anywhere}.tile.xl h3{font-size:44px}.tile p{font-size:15px;line-height:1.4}.tile.xl p{font-size:21px;max-width:26em}
.row{display:grid;grid-template-columns:64px minmax(0,1fr) 300px;gap:24px;align-items:center;padding:22px 0;border-top:1px solid #262b34}
.row .no{font-size:40px;font-weight:700;color:#5b6270}.row p{color:#aab1bd;font-size:16px}.bar{height:34px;border-radius:8px;background:var(--c);color:#14100a;font:600 15px/34px ui-monospace,monospace;padding-left:10px;white-space:nowrap}
.two{display:grid;grid-template-columns:1fr 1fr}.two>div{padding:64px 48px}
.step{display:grid;grid-template-columns:120px minmax(0,1fr);gap:28px;align-items:start;color:#14100a;background:var(--c);padding:52px max(28px,calc((100% - 1120px)/2))}
.step i{font-style:normal;display:grid;place-items:center;width:88px;height:88px;border-radius:50%;background:#14100a;color:#fff;font-size:34px;font-weight:700}.step p{font-size:30px;line-height:1.3;letter-spacing:-.015em;max-width:28em;overflow-wrap:anywhere}
code{overflow-wrap:anywhere;font:500 .86em ui-monospace,monospace;background:#14100a;color:#fff;border-radius:6px;padding:1px 7px}
.foot{font-size:15px;color:#aab1bd}
@media(max-width:760px){.tile,.tile.xl,.tile.wide{grid-column:span 6}.tile.xl b{font-size:84px}.row{grid-template-columns:44px minmax(0,1fr)}.row .bar{grid-column:2}.two{grid-template-columns:1fr}.step{grid-template-columns:minmax(0,1fr)}}`;

const page = (title, body) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style><body>${body}</body></html>`;
const hero = (color, kicker, title, lead) => `<header class="band ink" style="--c:${color}"><p class="kick">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></header>`;
const foot = (text) => `<footer class="band foot">${esc(text)}</footer>`;
const tile = (r, i, cls) => `<a class="tile ${cls}" style="--c:${COLORS[i % COLORS.length]}" href="${url(r)}"><span class="kick">${i + 1} · ${esc(topic(r))}</span><div><b>+${n(r.gain)}</b><h3>${esc(r.repo)}</h3></div><p>${esc(short(r.tagline, cls === 'xl' ? 190 : 110))}</p></a>`;
const source = (when) => `Stars counted by Flisk Ranker (ranker.flisk.si) on ${when}. Descriptions are the projects' own words. This page is made from the numbers by a fixed template, without AI.`;

function daily({ daily: rows, date }) {
  const total = rows.reduce((a, r) => a + r.gain, 0);
  return page(`Rising on GitHub, ${date}`, hero(COLORS[0], `Flisk daily · ${date}`, `${rows[0].name} leads with ${n(rows[0].gain)} new stars`, `The ten repos people starred most today: ${n(total)} new stars between them.`)
    + `<main class="band"><div class="grid">${rows.map((r, i) => tile(r, i, i === 0 ? 'xl' : i === 9 ? 'wide' : '')).join('')}</div></main>` + foot(source(date)));
}

function weekly({ weekly: rows, daily: today, date }) {
  const top = rows[0].gain;
  const by = Object.entries(rows.reduce((a, r) => ({ ...a, [topic(r)]: (a[topic(r)] ?? 0) + r.gain }), {})).sort((a, b) => b[1] - a[1]);
  const fresh = rows.filter((r) => !today.some((t) => t.repo === r.repo));
  return page(`The week on GitHub, ${date}`, hero(COLORS[1], `Flisk weekly · week to ${date}`, 'The week on GitHub', `${rows[0].repo} gained the most, ${n(top)} stars. ${by[0][0]} was the busiest topic.`)
    + `<section class="band"><h2>The ten that rose most</h2>${rows.map((r, i) => `<a class="row" href="${url(r)}"><span class="no">${i + 1}</span><div><h3>${esc(r.repo)}</h3><p>${esc(short(r.tagline))}</p></div><div><div class="bar" style="--c:${COLORS[i % COLORS.length]};width:${Math.round((r.gain / top) * 100)}%">+${n(r.gain)}</div></div></a>`).join('')}</section>`
    + `<section class="band ink" style="--c:${COLORS[2]}"><h2>Where the stars went</h2><div class="grid">${by.slice(0, 3).map(([t, g], i) => `<div class="tile" style="--c:${['#fff', '#FFF3C4', '#E7FBEA'][i]}"><span class="kick">${esc(t)}</span><b>+${n(g)}</b></div>`).join('')}</div></section>`
    + (fresh.length ? `<section class="band"><h2>Rose over the week, not only today</h2><div class="grid">${fresh.slice(0, 3).map((r, i) => tile(r, rows.indexOf(r), '')).join('')}</div></section>` : '') + foot(source(date)));
}

function release({ release: r }) {
  return page(`${r.product} ${r.version}`, hero(COLORS[5], `${r.product} · released ${r.date}`, `Version ${r.version}`, `${r.items.length} changes you may notice. Update with your package manager.`)
    + r.items.map((x, i) => `<section class="step" style="--c:${COLORS[i % COLORS.length]}"><i>${i + 1}</i><p>${code(x)}</p></section>`).join('')
    + foot('From the Flisk CLI changelog, by a fixed template, without AI.'));
}

// The two written templates. Their words come from the story file; here they show the shape with marked sample words.
function story({ weekly: rows }) {
  const r = rows[0];
  const steps = [['What it is', 'Two or three plain sentences, each from a listed source.'], ['Try it', 'The command we ran in a sealed container, and what it printed.'], ['What it does not do', 'The limits we found, so the reader does not have to.']];
  return page(`Story: ${r.name}`, hero(COLORS[3], 'Flisk story · sample words', `Why ${r.name} gained ${n(r.gain)} stars in a week`, short(r.tagline))
    + steps.map(([h, t], i) => `<section class="step" style="--c:${COLORS[(i + 1) % COLORS.length]}"><i>${i + 1}</i><div><h2>${h}</h2><p>${t}</p></div></section>`).join('')
    + foot('Signed "Flisk". Written with AI from the sources listed under it.'));
}

function news() {
  return page('News: sample', hero(COLORS[6], 'Flisk news · sample words', 'Flisk now works with Sentry', 'A made-up example of the announcement template. Nothing like this has shipped.')
    + `<div class="two"><div style="background:#14100a"><p class="kick">Before</p><h2>Errors in one place, your app in another</h2></div><div class="ink" style="--c:${COLORS[0]}"><p class="kick">Now</p><h2>One command shows both</h2></div></div>`
    + ['What changes for you, in one sentence.', 'What to do to get it: one command, and the link to the docs.', 'Where to say it does not work.'].map((t, i) => `<section class="step" style="--c:${COLORS[(i + 1) % COLORS.length]}"><i>${i + 1}</i><p>${t}</p></section>`).join('') + foot('Written by a person or with AI, from the sources listed under it.'));
}

mkdirSync(new URL('out/', import.meta.url), { recursive: true });
for (const [name, make] of Object.entries({ daily, weekly, release, story, news })) writeFileSync(new URL(`out/${name}.html`, import.meta.url), make(data));
