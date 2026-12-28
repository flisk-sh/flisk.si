// The one place that holds the subscribers and the signing key, and sends (docs/adr/0008).
import { newKeys, send } from './push.js';
import { isFresh, problem, readSubscription } from './rules.js';

export const FEED = 'https://flisk.si/updates.json';
export const BATCH = 40; // a free Worker may make 50 requests to outside services in one run
export const MOST = 20000;
const LOOK_MS = 5 * 60 * 1000;
const SEND_MS = 60 * 1000;

export class Store {
  /** sql is the SQLite of a Durable Object: exec(query, ...values) returns the rows. */
  constructor(sql, { fetcher = (...a) => fetch(...a), now = () => Date.now() } = {}) {
    this.sql = sql;
    this.fetcher = fetcher;
    this.now = now;
    sql.exec('CREATE TABLE IF NOT EXISTS subs (id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT UNIQUE NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, message TEXT NOT NULL, done INTEGER NOT NULL, last INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS keys (one INTEGER PRIMARY KEY, json TEXT NOT NULL)');
  }

  rows(query, ...values) { return [...this.sql.exec(query, ...values)]; }

  async keys() {
    const kept = this.rows('SELECT json FROM keys WHERE one = 1')[0];
    if (kept) return JSON.parse(kept.json);
    const made = await newKeys();
    // Two first requests can both get here: the first row wins and both answer with it.
    this.rows('INSERT OR IGNORE INTO keys (one, json) VALUES (1, ?)', JSON.stringify(made));
    return JSON.parse(this.rows('SELECT json FROM keys WHERE one = 1')[0].json);
  }

  subscribe(given) {
    const s = readSubscription(given);
    if (!s) return 400;
    const known = this.rows('SELECT id FROM subs WHERE endpoint = ?', s.endpoint)[0];
    if (!known && this.rows('SELECT COUNT(*) AS n FROM subs')[0].n >= MOST) return 503;
    this.rows('INSERT INTO subs (endpoint, p256dh, auth, created) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth',
      s.endpoint, s.p256dh, s.auth, new Date(this.now()).toISOString().slice(0, 10));
    return 204;
  }

  unsubscribe(endpoint) {
    if (typeof endpoint === 'string') this.rows('DELETE FROM subs WHERE endpoint = ?', endpoint);
    return 204;
  }

  /** A job for every fresh update that has none yet. It reaches who had subscribed by then. */
  async look() {
    const answer = await this.fetcher(FEED, { headers: { accept: 'application/json' } });
    if (!answer.ok) return;
    const list = await answer.json();
    for (const u of Array.isArray(list) ? list : []) {
      if (problem(u) || !isFresh(u, this.now())) continue;
      this.rows('INSERT OR IGNORE INTO jobs (id, message, done, last) VALUES (?, ?, 0, (SELECT COALESCE(MAX(id), 0) FROM subs))',
        u.id, JSON.stringify({ title: u.title, body: u.text, url: u.url, tag: u.id }));
    }
  }

  /** One batch of the oldest unfinished job. */
  async deliver() {
    const job = this.rows('SELECT * FROM jobs WHERE done < last ORDER BY rowid LIMIT 1')[0];
    if (!job) return;
    const batch = this.rows('SELECT * FROM subs WHERE id > ? AND id <= ? ORDER BY id LIMIT ?', job.done, job.last, BATCH);
    // Marked before sending: after a crash somebody misses one update, and nobody gets it twice.
    this.rows('UPDATE jobs SET done = ? WHERE id = ?', batch.length < BATCH ? job.last : batch.at(-1).id, job.id);
    const keys = await this.keys();
    await Promise.all(batch.map(async (s) => {
      try {
        const { status } = await send(s, job.message, keys, this.fetcher);
        if (status === 404 || status === 410) this.unsubscribe(s.endpoint);
        else if (status >= 300) console.log(`push answered ${status} from ${new URL(s.endpoint).hostname}`);
      } catch (e) {
        console.log(`push failed: ${e.name}`);
      }
    }));
  }

  /** What the alarm does. Returns how long to wait before the next one. */
  async tick() {
    try { await this.look(); } catch (e) { console.log(`feed not read: ${e.name}`); }
    await this.deliver();
    return this.rows('SELECT 1 FROM jobs WHERE done < last LIMIT 1').length ? SEND_MS : LOOK_MS;
  }
}
