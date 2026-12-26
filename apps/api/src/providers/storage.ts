import { mkdir, writeFile, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { env } from '../config.ts'
export interface Storage { put(key: string, data: Buffer, mime: string): Promise<void>; remove(key: string): Promise<void>; url(key: string): string }
const local: Storage = {
  async put(key, data) { const p = join(resolve(env.UPLOAD_DIR), key); await mkdir(dirname(p), { recursive: true }); await writeFile(p, data) },
  async remove(key) { await rm(join(resolve(env.UPLOAD_DIR), key), { force: true }) },
  url: (key) => `${env.API_URL}/media/${key}`,
}
function s3(): Storage {
  const c = new S3Client({ region: 'auto', endpoint: env.S3_ENDPOINT, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }, forcePathStyle: true })
  return {
    async put(Key, Body, ContentType) { await c.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key, Body, ContentType, CacheControl: 'public, max-age=31536000, immutable' })) },
    async remove(Key) { await c.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key })) },
    url: (key) => `${env.S3_PUBLIC_URL.replace(/\/$/, '')}/${key}`,
  }
}
export const storage: Storage = env.STORAGE_PROVIDER === 's3' ? s3() : local
