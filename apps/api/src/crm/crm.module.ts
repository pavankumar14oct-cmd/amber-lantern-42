import { Module } from '@nestjs/common';
import { CrmController } from './crm.controller.js';
import { ContactController } from './contact.controller.js';
import { CrmService } from './crm.service.js';
import { LeadCaptureService } from './lead-capture.service.js';

@Module({ controllers: [CrmController, ContactController], providers: [CrmService, LeadCaptureService], exports: [CrmService, LeadCaptureService] })
export class CrmModule {}
