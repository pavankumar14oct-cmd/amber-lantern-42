import { Module } from '@nestjs/common';
import { SeekerController } from './seeker.controller.js';
import { SeekerService } from './seeker.service.js';

@Module({ controllers: [SeekerController], providers: [SeekerService], exports: [SeekerService] })
export class SeekerModule {}
