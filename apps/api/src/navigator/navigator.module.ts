import { Module } from '@nestjs/common';
import { JobsModule } from '../jobs/jobs.module.js';
import { SeekerModule } from '../seeker/seeker.module.js';
import { AgencyService } from './agency.service.js';
import { AgentsService } from './agents.service.js';
import { NavigatorController } from './navigator.controller.js';

@Module({ imports: [JobsModule, SeekerModule], controllers: [NavigatorController], providers: [AgentsService, AgencyService], exports: [AgentsService, AgencyService] })
export class NavigatorModule {}
