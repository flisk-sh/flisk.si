// Web Push without a package: the message is encrypted for one browser (RFC 8291, aes128gcm) and signed with our key (VAPID, RFC 8292).

const text = new TextEncoder();
export const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function join(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' };

export async function encrypt(message, p256dh, auth) {
  const theirs = fromB64(p256dh);
  const theirKey = await crypto.subtle.importKey('raw', theirs, ECDH, false, []);
  const pair = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, pair.privateKey, 256));
  const ikm = await hkdf(fromB64(auth), shared, join(text.encode('WebPush: info\0'), theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, text.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, text.encode('Content-Encoding: nonce\0'), 12);
  // One record, and the byte 2 marks it as the last one.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(text.encode(message), new Uint8Array([2]))));
  // Header: salt, record size 4096, length of our public key, our public key.
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}

/** A new signing key, as it is stored: the public part for browsers, the private part as a JWK. */
export async function newKeys() {
  const pair = await crypto.subtle.generateKey(ECDSA, true, ['sign', 'verify']);
  return {
    publicKey: toB64(await crypto.subtle.exportKey('raw', pair.publicKey)),
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

export async function authorization(endpoint, keys, now = Date.now()) {
  const part = (o) => toB64(text.encode(JSON.stringify(o)));
  const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'mailto:hello@flisk.sh' })}`;
  const key = await crypto.subtle.importKey('jwk', keys.privateKey, ECDSA, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(body));
  return `vapid t=${body}.${toB64(signature)}, k=${keys.publicKey}`;
}

export async function send(subscription, message, keys, fetcher = fetch) {
  return fetcher(subscription.endpoint, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      authorization: await authorization(subscription.endpoint, keys),
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      // The push service keeps it two days for a browser that is closed.
      ttl: '172800',
      urgency: 'normal',
    },
    body: await encrypt(message, subscription.p256dh, subscription.auth),
  });
}
