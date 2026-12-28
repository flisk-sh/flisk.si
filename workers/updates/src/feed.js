// The one Durable Object: who to notify, our signing key, and which updates were sent. `sql` is ctx.storage.sql.
import { BROKEN, newSigningKey, send } from './push.js';

const BATCH = 40; // a free Worker may make 50 outside requests per run
const PAUSE = 60000;
const FRESH = 7 * 86400000;
const TRIES = 3;
const AT_ONCE = 6; // a Worker opens this many connections at a time

const accepted = (status) => status >= 200 && status < 300;
const dead = (status) => status === 404 || status === 410 || status === BROKEN;
const later = (status) => status === 0 || status === 429 || status >= 500;
export const MOST = 50000;

export const WELCOME = {
  title: 'Product updates are on',
  body: 'You will hear about major releases and fixes, at most once a week.',
  url: 'https://updates.flisk.si/',
};

export class Sender {
  constructor({ storage, updates, fetchImpl = fetch, now = Date.now }) {
    Object.assign(this, { storage, updates, fetchImpl, now });
    const sql = storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS subs (id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT UNIQUE NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, added TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, after_sub INTEGER NOT NULL, last_sub INTEGER NOT NULL, done INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS retries (job TEXT NOT NULL, sub INTEGER NOT NULL, tries INTEGER NOT NULL, PRIMARY KEY (job, sub))');
    sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }

  rows(query, ...params) {
    return this.storage.sql.exec(query, ...params).toArray();
  }

  async signing() {
    const saved = this.rows("SELECT v FROM kv WHERE k = 'signing'")[0];
    if (saved) return JSON.parse(saved.v);
    const made = await newSigningKey();
    // Another request may have made one while we waited: the first one stored wins.
    this.rows("INSERT OR IGNORE INTO kv (k, v) VALUES ('signing', ?)", JSON.stringify(made));
    return JSON.parse(this.rows("SELECT v FROM kv WHERE k = 'signing'")[0].v);
  }

  async subscribe({ endpoint, keys }) {
    const known = this.rows('SELECT id FROM subs WHERE endpoint = ?', endpoint)[0];
    if (!known && this.rows('SELECT COUNT(*) AS n FROM subs')[0].n >= MOST) return { full: true };
    this.rows(
      'INSERT INTO subs (endpoint, p256dh, auth, added) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth',
      endpoint, keys.p256dh, keys.auth, new Date(this.now()).toISOString().slice(0, 10),
    );
    if (known) return { added: false };
    const status = await send({ endpoint, keys }, WELCOME, await this.signing(), this.fetchImpl);
    // Kept only when the push service took the first one, so made-up addresses do not fill the list.
    if (!accepted(status)) {
      this.unsubscribe(endpoint);
      return { refused: true };
    }
    return { added: true };
  }

  unsubscribe(endpoint) {
    this.rows('DELETE FROM subs WHERE endpoint = ?', endpoint);
  }

  // Queues an update on the day in its name. Each goes to those subscribed then; an old file is never sent.
  async sync() {
    const last = this.rows('SELECT COALESCE(MAX(id), 0) AS n FROM subs')[0].n;
    let next = Infinity;
    for (const update of this.updates) {
      if (this.rows('SELECT 1 FROM jobs WHERE id = ?', update.id).length) continue;
      const day = Date.parse(update.date);
      if (day > this.now()) {
        next = Math.min(next, day);
        continue;
      }
      const done = this.now() - day > FRESH || !last ? 1 : 0;
      this.rows('INSERT INTO jobs (id, after_sub, last_sub, done) VALUES (?, 0, ?, ?)', update.id, last, done);
    }
    // Also picks up a job whose alarm was lost.
    if (this.pending()) next = this.now();
    const booked = await this.storage.getAlarm();
    if (next !== Infinity && (booked === null || booked > next)) await this.storage.setAlarm(next);
  }

  pending() {
    return this.rows('SELECT 1 FROM jobs WHERE done = 0 UNION ALL SELECT 1 FROM retries LIMIT 1').length > 0;
  }

  // One batch: the next subscribers of an update, or else those the push service did not take before.
  async alarm() {
    await this.sync();
    const job = this.rows('SELECT * FROM jobs WHERE done = 0 ORDER BY id LIMIT 1')[0];
    const id = job?.id ?? this.rows('SELECT job FROM retries LIMIT 1')[0]?.job;
    if (!id) return;
    const batch = job
      ? this.rows('SELECT *, 0 AS tries FROM subs WHERE id > ? AND id <= ? ORDER BY id LIMIT ?', job.after_sub, job.last_sub, BATCH)
      : this.rows('SELECT subs.*, retries.tries FROM retries JOIN subs ON subs.id = retries.sub WHERE retries.job = ? ORDER BY subs.id LIMIT ?', id, BATCH);
    const update = this.updates.find((u) => u.id === id);

    // Booked before sending: if this run dies, nobody gets the same notification twice.
    if (job && batch.length) this.rows('UPDATE jobs SET after_sub = ? WHERE id = ?', batch.at(-1).id, id);
    else if (job) this.rows('UPDATE jobs SET done = 1 WHERE id = ?', id);
    else if (!batch.length) this.rows('DELETE FROM retries WHERE job = ?', id);
    if (!job) for (const s of batch) this.rows('DELETE FROM retries WHERE job = ? AND sub = ?', id, s.id);

    // A file taken back before it was all sent stops here.
    if (update && batch.length) {
      const signing = await this.signing();
      const message = { title: update.title, body: update.text, url: update.link, tag: update.id };
      let sent = 0;
      for (let at = 0; at < batch.length; at += AT_ONCE) {
        await Promise.all(batch.slice(at, at + AT_ONCE).map(async (s) => {
          const status = await send({ endpoint: s.endpoint, keys: s }, message, signing, this.fetchImpl);
          if (accepted(status)) sent++;
          else if (dead(status)) this.unsubscribe(s.endpoint);
          else if (later(status) && s.tries + 1 < TRIES) this.rows('INSERT OR REPLACE INTO retries (job, sub, tries) VALUES (?, ?, ?)', id, s.id, s.tries + 1);
        }));
      }
      console.log(`update ${id}: ${sent} of ${batch.length} accepted`);
    }
    if (this.pending()) await this.storage.setAlarm(this.now() + PAUSE);
    else await this.sync();
  }
}
