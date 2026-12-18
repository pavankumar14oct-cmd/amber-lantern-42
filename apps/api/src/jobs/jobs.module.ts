import { Module } from '@nestjs/common';
import { SeekerModule } from '../seeker/seeker.module.js';
import { ApplicationsService } from './applications.service.js';
import { JobsController } from './jobs.controller.js';
import { JobsService } from './jobs.service.js';
import { DiscoverService } from './discover.service.js';

@Module({ imports: [SeekerModule], controllers: [JobsController], providers: [JobsService, ApplicationsService, DiscoverService], exports: [JobsService, ApplicationsService] })
export class JobsModule {}
