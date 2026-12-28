// One file is one update: updates/2027-01-04-short-links.md, with title, text and link between two --- lines.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const NAME = /^(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\.md$/;
const OURS = /^https:\/\/([a-z0-9-]+\.)*flisk\.(si|sh)(\/|$)/;
const DAY = 86400000;

export function parseUpdate(name, source) {
  const date = NAME.exec(name)?.[1];
  if (!date || Number.isNaN(Date.parse(date))) throw new Error(`${name}: want YYYY-MM-DD-words.md`);
  const head = /^---\n([\s\S]*?)\n---\s*$/.exec(source.replace(/\r\n/g, '\n'))?.[1];
  if (head === undefined) throw new Error(`${name}: want title, text and link between two --- lines, and nothing after`);
  const fields = Object.fromEntries(head.split('\n').map((line) => {
    const at = line.indexOf(':');
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  }));
  const { title, text, link } = fields;
  if (!title || title.length > 50) throw new Error(`${name}: title must have 1 to 50 characters`);
  if (!text || text.length > 120) throw new Error(`${name}: text must have 1 to 120 characters`);
  if (!link || !OURS.test(link)) throw new Error(`${name}: link must be an https address of flisk.si or flisk.sh`);
  return { id: name.slice(0, -3), date, title, text, link };
}

// Newest first. At most one update a week, so nobody turns notifications off because of us.
export function readUpdates(dir) {
  const updates = readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== 'README.md')
    .map((name) => parseUpdate(name, readFileSync(join(dir, name), 'utf8')))
    .sort((a, b) => b.id.localeCompare(a.id));
  updates.forEach((u, i) => {
    const older = updates[i + 1];
    if (older && Date.parse(u.date) - Date.parse(older.date) < 7 * DAY) throw new Error(`${u.id}: less than a week after ${older.id}`);
  });
  return updates;
}
