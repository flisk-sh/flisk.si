// What we accept: from a browser that subscribes, and from the list of updates that the site publishes.
import { fromB64 } from './push.js';

// The push services of the browsers. The Worker posts to the address a visitor gives, so it must be one of these.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

export function readSubscription(given) {
  const { endpoint, keys } = given ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return null;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.port || url.username || !PUSH_HOSTS.test(url.hostname)) return null;
    const p256dh = fromB64(keys.p256dh);
    if (p256dh.length !== 65 || p256dh[0] !== 4 || fromB64(keys.auth).length !== 16) return null;
  } catch { return null; }
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth };
}

const OURS = /^https:\/\/([a-z0-9-]+\.)?flisk\.(si|sh)(\/|$)/;

/** The problem with one update, or null. */
export function problem(u) {
  if (typeof u?.id !== 'string' || !u.id) return 'no id';
  if (typeof u.title !== 'string' || !u.title || u.title.length > 50) return 'title must have 1 to 50 characters';
  if (typeof u.text !== 'string' || !u.text || u.text.length > 120) return 'text must have 1 to 120 characters';
  if (typeof u.url !== 'string' || !OURS.test(u.url)) return 'url must be an https address on flisk.si or flisk.sh';
  if (Number.isNaN(Date.parse(u.date))) return 'no date';
  return null;
}

// Only a fresh update is sent. An old one that shows up again, say after a rename, stays on the page and rings nobody.
export const FRESH_MS = 3 * 24 * 3600 * 1000;
export const isFresh = (u, now) => now - Date.parse(u.date) < FRESH_MS;
