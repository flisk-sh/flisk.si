// updates.flisk.si (docs/adr/0010).
import { DurableObject } from 'cloudflare:workers';
import { Sender } from './feed.js';
import { handle } from './app.js';
import updates from './updates.gen.js';

export class Feed extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sender = new Sender({ storage: ctx.storage, updates });
  }

  async publicKey() {
    // The first visit after a deploy queues what the deploy brought.
    await this.sender.sync();
    return (await this.sender.signing()).public;
  }

  async sync() {
    await this.sender.sync();
  }

  async subscribe(subscription) {
    await this.sender.sync();
    return this.sender.subscribe(subscription);
  }

  unsubscribe(endpoint) {
    this.sender.unsubscribe(endpoint);
  }

  async alarm() {
    await this.sender.alarm();
  }
}

export default {
  fetch(request, env, ctx) {
    const feed = () => env.FEED.get(env.FEED.idFromName('feed'), { locationHint: 'weur' });
    return handle(request, { updates, feed, waitUntil: (p) => ctx.waitUntil(p) });
  },
};
