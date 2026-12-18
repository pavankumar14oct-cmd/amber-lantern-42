// Separate worker container (HLD s02/s09): consumes BullMQ queues and drains the outbox.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { QueueService } from './common/queue.service.js';
import { OutboxService } from './common/outbox.service.js';
import { IngestionService } from './ingestion/ingestion.service.js';
import { RewriteService } from './ingestion/rewrite.service.js';
import { AgentsService } from './navigator/agents.service.js';

const app = await NestFactory.createApplicationContext(AppModule);
app.enableShutdownHooks();
await app.init();
await app.get(IngestionService).bootstrap();
await app.get(RewriteService).bootstrap();
await app.get(AgentsService).bootstrap();
const queues = app.get(QueueService);
queues.startWorkers(process.env.WORKER_QUEUES?.split(','));
const outbox = app.get(OutboxService);
let stopping = false;
process.on('SIGTERM', () => { stopping = true; });
while (!stopping) {
  await outbox.drain().catch((e) => console.error('outbox drain', e));
  await new Promise((r) => setTimeout(r, 1000));
}
await app.close();
