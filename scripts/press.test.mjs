// The fixed templates of Flisk Press: what they refuse to make, and what they keep out of search (docs/adr/0014).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { catalogued, change, icon, ours, own, releasePage } from '../press/releases.mjs';
import { TOPICS, cover, daily, scan, fit, listed, shelf, trend, weekly, retire, voto, words, write } from '../press/build.mjs';

const list = Array.from({ length: 10 }, (_, i) => ({ repo: `owner/repo-${i}`, gain: 100 - i, tagline: 'Does one thing.', kind: 'code/x', stars: 500 }));

test('too little data makes no page', () => {
  assert.equal(daily(list.slice(0, 4), '2027-01-01'), null);
  assert.equal(weekly(list.slice(0, 4), '2027-01-01'), null);
  assert.equal(shelf('apps', list, [], '2027-01-01'), null);
  assert.equal(trend('today', list.slice(0, 4), '2027-01-01'), null);
});

test('a list that barely changed is kept out of search', () => {
  assert.equal(daily(list, '2027-01-02', list.slice(0, 7).map((r) => r.repo)).noindex, true);
  assert.equal(daily(list, '2027-01-02', list.slice(0, 6).map((r) => r.repo)).noindex, false);
});

test('words from a repo never become markup or a Liquid tag', () => {
  const evil = [{ ...list[0], tagline: '<script>x</script> {% include a %} {{ site }}' }, ...list.slice(1)];
  const { body } = daily(evil, '2027-01-01');
  assert.ok(!body.includes('<script') && !body.includes('{%') && !body.includes('{{'));
});

test('a description is English, whole words, and no comma before the cut', () => {
  assert.equal(words('现代任务管理器 · A modern task manager.'), 'A modern task manager.');
  assert.equal(words('装进口袋：手机本机运行。'), '');
  assert.equal(words('Small, fast, and very very very long', 12), 'Small, fast…');
});

test('a page that exists is left alone', () => {
  const root = mkdtempSync(join(tmpdir(), 'press-'));
  const page = daily(list, '2027-01-01');
  assert.equal(write(root, page, '2027-01-01'), true);
  assert.equal(write(root, page, '2027-01-01'), false);
  assert.match(readFileSync(join(root, page.path, 'index.html'), 'utf8'), /^---\nlayout: press\n/);
});

test('a new page joins the sitemap once, among the pages of this site', () => {
  const map = '<urlset>\n  <url><loc>https://flisk.si/</loc></url>\n  <url><loc>https://agents.flisk.si/</loc></url>\n</urlset>\n';
  const next = listed(listed(map, ['blog/week-2027-01-04']), ['blog/week-2027-01-04']);
  assert.equal(next, map.replace('  <url><loc>https://agents', '  <url><loc>https://flisk.si/blog/week-2027-01-04/</loc></url>\n  <url><loc>https://agents'));
});

test('a face swap or a hacking agent is not put forward', () => {
  for (const s of ['real time face swap and one-click video deepfake', 'Autonomous Hacking Agent for Red Team', 'AI autonomous penetration testing system']) assert.equal(fit(s), false, s);
  assert.equal(fit('A modern task manager.'), true);
});

test('every Ranker topic has its own name, and a thin topic page leaves search', () => {
  assert.equal(TOPICS.learning, 'Learning');
  const root = mkdtempSync(join(tmpdir(), 'press-'));
  write(root, shelf('code', list, [], '2027-01-04'), '2027-01-04');
  assert.equal(retire(root, 'blog/topics/code'), true);
  assert.match(readFileSync(join(root, 'blog/topics/code/index.html'), 'utf8'), /\nnoindex: true\n/);
  assert.equal(retire(root, 'blog/topics/apps'), false);
});

test('a topic is counted over the whole list, not the ten shown, and the page says what is left out', () => {
  const wide = [...list, ...Array.from({ length: 5 }, (_, i) => ({ repo: `w/app-${i}`, gain: 1000, tagline: 'An app.', kind: 'apps/x' }))];
  const { description, body } = weekly([...wide.slice(0, 10), ...wide.slice(10)], '2027-01-04');
  assert.match(description, /Apps was the busiest topic of the 15 counted/);
  assert.ok(body.includes('+5,000') && body.includes('across 15 repos'));
  assert.ok(body.includes('face swap, deepfake and hacking tools are left out'));
});


test('what VOTO has is on the daily page, and a VOTO that is down or closed leaves no band', async () => {
  const id = '01a2bcd4-a2b1-7001-a608-fd3ccde631ad';
  const asked = [];
  const got = await voto(async (url) => {
    asked.push(url);
    if (url.endsWith('/results')) return { items: [{ rank: 1, launch: { listing_id: id, name: 'Won', tagline: 'It won.' } }] };
    return { launches: [{ listing_id: id, name: '<b>New</b>', tagline: 'Out today.' }, { listing_id: '../x', name: 'Bad', tagline: '' }, { listing_id: id, name: 'Swap', tagline: 'face swap app' }] };
  }, new Date('2027-01-05T08:20:00Z'));
  assert.ok(asked[0].endsWith('/days/2027-01-04/results'));
  assert.deepEqual(got.map((l) => l.kicker), ['No. 1 on 4 January', 'Launching 5 January']);
  const { body } = daily(list, '2027-01-05', [], got);
  assert.ok(body.includes(`voto.flisk.si/listings/${id}`) && !body.includes('<b>New'));
  const none = await voto(async () => { throw new Error('423'); });
  assert.ok(!daily(list, '2027-01-05', [], none).body.includes('VOTO'));
});

test('every class of the blog starts with p-, so the site stylesheet cannot reach it', () => {
  const { body } = daily(list, '2027-01-01', [], [{ id: 'x', name: 'A', tagline: 'B.', kicker: 'Launching today' }]);
  const used = [...(body + trend('week', list, '2027-01-01').body + shelf('code', list, list, '2027-01-01').body + cover({ today: list }, list, '2027-01-01')).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/));
  assert.deepEqual(used.filter((c) => !c.startsWith('p-')), []);
});

test('a row says whose repo it is, and a long name has places to break', () => {
  const long = list.map((r, i) => ({ ...r, repo: `me/awesome_agentSkills.kit-${i}` }));
  const { body } = daily(long, '2027-01-01');
  assert.ok(body.includes('<small>me/</small>') && body.includes('awesome_<wbr>agent<wbr>Skills.<wbr>kit-<wbr>9'));
});

test('a week with no known topic still makes its page, without the topic numbers', () => {
  const page = weekly(list.map((r) => ({ ...r, kind: '' })), '2027-01-04');
  assert.ok(!page.description.includes('busiest') && !page.body.includes('Where the stars went'));
});

test('a shelf ranks by all stars, and the front links only topics that have a page', () => {
  const all = list.map((r, i) => ({ ...r, stars: i * 1000, kind: 'code/servers' }));
  const page = shelf('code/servers', all, [], '2027-01-04');
  assert.equal(page.repos[0], 'owner/repo-9');
  assert.ok(page.body.includes('★ 9,000') && page.body.includes('art/code.svg'));
  const front = cover({ today: list }, all, '2027-01-04');
  assert.ok(front.includes('/blog/topics/code/') && front.includes('/blog/topics/code/servers/') && !front.includes('/blog/topics/apps/'));
});

test('adult and hacking projects are not listed, and a shelf says how many it chose from', () => {
  for (const s of ['o/Hentai-Park a client', 'x/hackingtool ALL IN ONE Hacking Tool', 'x/pentagi agents for penetration testing', 'x/y adult content client']) assert.equal(fit(s), false, s);
  const many = Array.from({ length: 50 }, (_, i) => ({ repo: `o/r${i}`, stars: i, tagline: 'A.', kind: 'code/git' }));
  const page = shelf('code', many, [], '2027-01-04');
  assert.match(page.title, /the 40 most starred of 50/);
  assert.ok(!page.body.includes('/blog/topics/code/servers/'));
});

// GitHub Pages builds with Jekyll 3, where where_exp takes one comparison. "a or b" stopped the whole site from building on 2026-12-31.
test('no where_exp of the blog joins two comparisons', () => {
  for (const f of ['../blog/index.html', '../blog/stories.json']) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), 'utf8'), /where_exp: "p", "[^"]* (or|and) /);
});

test('upkeep is not a change a reader sees, and a release with little to say has no page', () => {
  for (const s of ['chore: bump x', 'ci: run tests', 'docs: readme', 'fix(deps): bump y', 'v1.2.3']) assert.equal(change(s), null, s);
  assert.deepEqual(change('feat(cli): run two services (#4)'), { group: 'added', text: 'Run two services' });
  assert.equal(releasePage({ repo: 'a', tag: 'v1.0.0', date: '2027-01-01', changes: [change('fix: one')] }), null);
  const page = releasePage({ repo: '.github', tag: 'v1.0.0', date: '2027-01-01', changes: [change('feat: {{ x }}'), change('fix: two')] });
  assert.equal(page.path, 'blog/releases/github-1-0-0');
  assert.ok(!page.body.includes('{{'));
});

test('an addition is dated from the catalog, or from the day its repository was made', () => {
  const yaml = '  - name: A\n    url: https://a.flisk.si\n    text: Does A.\n  - name: B\n    url: https://b.example\n    text: Does B.\n    added: 2027-01-02\n  - name: C\n    url: https://c.example\n    text: No date.\n';
  const got = catalogued(yaml, [{ name: 'a', html_url: 'https://github.com/flisk-sh/a', created_at: '2026-12-01T00:00:00Z' }]);
  assert.deepEqual(got.map((i) => i.name), ['B', 'A']);
});

test('a click on a repo goes to Ranker, never straight to GitHub', () => {
  const html = daily(list, '2027-01-01').body + cover({ today: list }, list, '2027-01-01') + releasePage({ repo: 'gel', tag: 'v1.0.0', date: '2027-01-01', changes: [change('feat: a'), change('fix: b')] }).body;
  assert.ok(html.includes('https://ranker.flisk.si/owner/repo-0'));
  assert.equal(ours('https://github.com/flisk-sh/gel/tree/main', new Set(['gel'])), 'https://ranker.flisk.si/flisk-sh/gel');
  assert.equal(ours('https://github.com/flisk-sh/nope', new Set()), '/blog/releases/');
  assert.doesNotMatch(html, /href="https:\/\/github\.com/);
});

test('a release page is not a story issue, and a version raise is not a change', () => {
  const root = mkdtempSync(join(tmpdir(), 'press-'));
  const page = releasePage({ repo: 'gel', tag: 'v1.0.0', date: '2027-01-01', changes: [change('feat: release notes for each app'), change('fix: merge duplicate services')] });
  write(root, page, '2027-01-01');
  assert.doesNotMatch(readFileSync(join(root, page.path, 'index.html'), 'utf8'), /^repos:/m);
  assert.equal(change('Raise the version to 0.6.0'), null);
  assert.equal(change('Rebuild cli/dist for main 99e374f'), null);
});

test('a scan makes a page with pictures, only https, and leaves search when little is new', () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ title: `Game <${i}>`, url: `https://example.com/${i}`, image: i ? `https://img.example/${i}.jpg` : 'javascript:x', about: '{{ site }}', points: 10 }));
  const page = scan('games', { items, more: [{ title: 'Bad', url: 'javascript:alert(1)' }] }, '2027-01-04');
  assert.equal(page.path, 'blog/games-2027-01-04');
  assert.ok(page.body.includes('Trending browser games') && !page.body.includes('Steam'));
  assert.equal(page.repos.length, 6);
  const root = mkdtempSync(join(tmpdir(), 'press-'));
  write(root, page, '2027-01-04');
  // The blog front finds today's pages by this line.
  assert.match(readFileSync(join(root, page.path, 'index.html'), 'utf8'), /\nscan: true\n/);
  assert.ok(page.body.includes('class="p-shot"') && !page.body.includes('javascript:') && !page.body.includes('{{') && !page.body.includes('<0>'));
  assert.equal(scan('games', { items, more: [] }, '2027-01-05', page.repos).noindex, true);
  assert.equal(scan('videos', { items: items.slice(0, 2), more: [] }, '2027-01-04'), null);
  assert.equal(scan('videos', null, '2027-01-04'), null);
});

test('every repository has a logo, and each one is a file on the site', () => {
  for (const repo of ['gel', 'readme-score', 'flisk-template-vue', 'codeql-goose', 'releases', 'never-heard-of']) assert.ok(existsSync(new URL(`../assets/icons/${icon(repo)}.svg`, import.meta.url)), repo);
  assert.equal(icon('pages'), 'put-my-page-online');
  assert.equal(own('https://link-preview.flisk.si', 'checks'), 'link-preview');
  assert.equal(own('https://example.com', 'checks'), 'checks');
});

test('a thin release page stays out of search, a full one does not', () => {
  const r = (n) => ({ repo: 'gel', tag: 'v1.0.0', date: '2027-01-01', changes: Array.from({ length: n }, (_, i) => change(`feat: thing ${i}`)) });
  assert.equal(releasePage(r(3)).noindex, true);
  assert.equal(releasePage(r(4)).noindex, false);
});

test('a long address stays inside its card, and the header stacks on a phone', () => {
  const css = readFileSync(new URL('../assets/press.css', import.meta.url), 'utf8');
  assert.match(css, /\.p-card p \{ min-width: 0; overflow-wrap: anywhere; \}/);
  assert.match(css, /\.press-top \{ flex-direction: column;/);
});
