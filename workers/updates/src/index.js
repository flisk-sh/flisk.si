// updates.flisk.si. The files in public/ are served by Cloudflare; only /api/ comes here.
import { DurableObject } from 'cloudflare:workers';
import { Store } from './updates.js';
import { handle } from './api.js';

export class Updates extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.store = new Store(ctx.storage.sql);
  }

  async fetch(request) {
    // The first visit starts the alarm, and every later one restarts it if it ever stopped.
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 1000);
    return handle(request, this.store);
  }

  async alarm() {
    let wait = 5 * 60 * 1000;
    try { wait = await this.store.tick(); } finally { await this.ctx.storage.setAlarm(Date.now() + wait); }
  }
}

export default {
  fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.UPDATES.get(env.UPDATES.idFromName('all')).fetch(request);
  },
};
