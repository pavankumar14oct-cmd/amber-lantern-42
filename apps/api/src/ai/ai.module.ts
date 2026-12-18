import { Module } from '@nestjs/common';
import { SeekerModule } from '../seeker/seeker.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({ imports: [SeekerModule], controllers: [AiController], providers: [AiService], exports: [AiService] })
export class AiModule {}
