// Vercel entry for the API (client demo). One function serves every route; vercel.json sends all paths here.
// Queued jobs run inside the request (QUEUES_INLINE=1), so no separate worker is needed.
import { createApp } from '../dist/bootstrap.js';

let ready;
function handler() {
  ready ??= createApp()
    .then(async (app) => { await app.init(); return app.getHttpAdapter().getInstance(); })
    .catch((e) => { ready = undefined; throw e; }); // a failed start must not stick for the life of the instance
  return ready;
}

export default async function (req, res) {
  (await handler())(req, res);
}
