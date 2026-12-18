import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/auth.js';
import { InfraModule } from './common/infra.module.js';
import { EmailModule } from './email/email.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CrmModule } from './crm/crm.module.js';
import { CommerceModule } from './commerce/commerce.module.js';
import { AiModule } from './ai/ai.module.js';
import { NavigatorModule } from './navigator/navigator.module.js';
import { HealthController } from './health.controller.js';
import { StorageModule } from './storage/storage.service.js';
import { FilesController } from './storage/files.controller.js';
import { SeekerModule } from './seeker/seeker.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { IngestionModule } from './ingestion/ingestion.module.js';

@Module({
  imports: [InfraModule, EmailModule, StorageModule, AuthModule, SeekerModule, JobsModule, IngestionModule, CrmModule, CommerceModule, AiModule, NavigatorModule],
  controllers: [HealthController, FilesController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
