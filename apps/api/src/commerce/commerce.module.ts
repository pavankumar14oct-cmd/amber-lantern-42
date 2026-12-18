import { Global, Module } from '@nestjs/common';
import { CommerceController } from './commerce.controller.js';
import { CommerceService } from './commerce.service.js';
import { EntitlementsService } from './entitlements.service.js';

@Global()
@Module({ controllers: [CommerceController], providers: [CommerceService, EntitlementsService], exports: [CommerceService, EntitlementsService] })
export class CommerceModule {}
