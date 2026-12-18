import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller.js';
import { IngestionService } from './ingestion.service.js';
import { RewriteService } from './rewrite.service.js';
import { AiModule } from '../ai/ai.module.js';

@Module({ imports: [AiModule], controllers: [IngestionController], providers: [IngestionService, RewriteService], exports: [IngestionService, RewriteService] })
export class IngestionModule {}
