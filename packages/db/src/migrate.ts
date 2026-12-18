import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import { createDb } from './index.js';

const { db, pool } = createDb();
await pool.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');
await migrate(db, { migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)) });
await pool.end();
console.log('migrations applied');
