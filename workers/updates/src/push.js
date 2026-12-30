// Web Push with WebCrypto only: the message is encrypted for one browser (RFC 8291, aes128gcm) and the request is
// signed with our own key (VAPID, RFC 8292). No outside notification service.
const bytes = (text) => new TextEncoder().encode(text);

export const b64u = (data) => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g, '-').replace(/\//g, '_').replaceAll('=', '');
export const unb64u = (text) => Uint8Array.from(atob(String(text).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

const hkdf = async (salt, ikm, info, length) => {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
};

// The hosts of the browser makers' push services. The Worker posts to an address a visitor sent, so nothing else is taken.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];

export function validSubscription(sub) {
  try {
    const { endpoint, keys } = sub;
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || endpoint.length > 1000) return false;
    if (!PUSH_HOSTS.some((host) => host.test(url.hostname))) return false;
    const key = unb64u(keys.p256dh);
    return key.length === 65 && key[0] === 4 && unb64u(keys.auth).length === 16;
  } catch {
    return false;
  }
}

export async function encrypt(payload, keys) {
  const theirs = unb64u(keys.p256dh);
  const theirKey = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const mine = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const minePublic = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, mine.privateKey, 256));
  const ikm = await hkdf(unb64u(keys.auth), shared, join(bytes('WebPush: info\0'), theirs, minePublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, bytes('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, bytes('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // 0x02 marks the last (here: only) record.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(bytes(payload), [2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, minePublic.length]), minePublic, sealed);
}

export async function newSigningKey() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return {
    private: await crypto.subtle.exportKey('jwk', pair.privateKey),
    public: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)),
  };
}

export async function authorization(endpoint, signing, now = Date.now()) {
  const part = (value) => b64u(bytes(JSON.stringify(value)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'mailto:hello@flisk.si' })}`;
  const key = await crypto.subtle.importKey('jwk', signing.private, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(unsigned));
  return `vapid t=${unsigned}.${b64u(signature)}, k=${signing.public}`;
}

// The push service's status, 0 when it did not answer, or BROKEN when the browser's keys cannot be used.
export const BROKEN = -1;

export async function send(subscription, message, signing, fetchImpl = fetch) {
  let body;
  try {
    // A key that is not a point on the curve passes the length test and fails here.
    body = await encrypt(JSON.stringify(message), subscription.keys);
  } catch {
    return BROKEN;
  }
  try {
    const response = await fetchImpl(subscription.endpoint, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        authorization: await authorization(subscription.endpoint, signing),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        // A week: a computer that was off still gets it.
        ttl: '604800',
        urgency: 'normal',
      },
      body,
      signal: AbortSignal.timeout(10000),
    });
    await response.body?.cancel();
    return response.status;
  } catch {
    return 0;
  }
}
