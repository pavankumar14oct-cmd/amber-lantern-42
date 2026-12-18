import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../common/auth.js';
import { forbidden } from '../common/errors.js';
import { StorageService } from './storage.service.js';

/** Serves signed local-driver links (dev/test only; production links point straight at S3). */
@Controller('files')
export class FilesController {
  constructor(private storage: StorageService) {}
  @Public() @Get()
  async get(@Query('key') key: string, @Query('exp') exp: string, @Query('sig') sig: string, @Query('name') name: string, @Res() res: Response) {
    if (!this.storage.verifyLocal(key, Number(exp), sig)) throw forbidden('link_expired');
    res.setHeader('Cache-Control', 'private, no-store');
    res.attachment(name || 'file');
    res.send(await this.storage.get(key));
  }
}
