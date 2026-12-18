import { Global, Injectable, Module } from '@nestjs/common';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { config } from '../config.js';
import { hmac } from '../common/crypto.js';

/**
 * Private document storage (HLD s03/s10): encrypted private S3 bucket in me-central-1, time-limited links.
 * STORAGE_DRIVER=local keeps files on disk and serves them through signed /files URLs (dev and tests).
 */
@Injectable()
export class StorageService {
  private driver = process.env.STORAGE_DRIVER ?? (config().NODE_ENV === 'test' ? 'local' : 's3');
  private root = process.env.STORAGE_DIR ?? join(process.cwd(), '.storage');
  private s3 = new S3Client({
    region: config().S3_REGION,
    endpoint: config().S3_ENDPOINT,
    forcePathStyle: !!config().S3_ENDPOINT,
    credentials: config().S3_ACCESS_KEY ? { accessKeyId: config().S3_ACCESS_KEY!, secretAccessKey: config().S3_SECRET_KEY! } : undefined,
  });

  async put(key: string, body: Buffer, contentType: string) {
    if (this.driver === 'local') {
      const p = join(this.root, key);
      await mkdir(dirname(p), { recursive: true });
      await writeFile(p, body);
      return;
    }
    await this.s3.send(new PutObjectCommand({ Bucket: config().S3_BUCKET, Key: key, Body: body, ContentType: contentType, ServerSideEncryption: 'AES256' }));
  }

  async get(key: string): Promise<Buffer> {
    if (this.driver === 'local') return readFile(join(this.root, key));
    const r = await this.s3.send(new GetObjectCommand({ Bucket: config().S3_BUCKET, Key: key }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }

  async remove(key: string) {
    if (this.driver === 'local') return rm(join(this.root, key), { force: true });
    await this.s3.send(new DeleteObjectCommand({ Bucket: config().S3_BUCKET, Key: key }));
  }

  /** Short-lived download link. Default 5 minutes; never cached by CloudFront. */
  async signedUrl(key: string, fileName: string, ttlSec = 300): Promise<string> {
    const disposition = `attachment; filename="${fileName.replace(/[^\w.\- ]/g, '_')}"`;
    if (this.driver === 'local') {
      const exp = Math.floor(Date.now() / 1000) + ttlSec;
      const sig = hmac(config().SESSION_SECRET, `${key}:${exp}`);
      return `${process.env.API_PUBLIC_URL ?? ''}/files?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}&name=${encodeURIComponent(fileName)}`;
    }
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: config().S3_BUCKET, Key: key, ResponseContentDisposition: disposition }), { expiresIn: ttlSec });
  }

  verifyLocal(key: string, exp: number, sig: string) {
    return this.driver === 'local' && exp > Date.now() / 1000 && hmac(config().SESSION_SECRET, `${key}:${exp}`) === sig;
  }
}

@Global()
@Module({ providers: [StorageService], exports: [StorageService] })
export class StorageModule {}
