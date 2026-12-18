import { createApp } from './bootstrap.js';
import { config } from './config.js';

const app = await createApp();
await app.listen(config().PORT);
console.log(`api listening on :${config().PORT}`);
