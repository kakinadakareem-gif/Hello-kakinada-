/* Cloudflare R2 speaks the S3 protocol, so the real adapter is run against an S3 server when one is available: moto_server -p 9555 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const bin = (() => { try { return execFileSync('which', ['moto_server'], { encoding: 'utf8' }).trim() } catch { return '' } })()
test('photos are written, opened and removed over the S3 protocol, and old ones can be moved', { skip: bin ? false : 'moto_server is not installed' }, async () => {
  const s = spawn(bin, ['-H', '127.0.0.1', '-p', '9555'], { stdio: 'ignore' }); try {
    const at = 'http://127.0.0.1:9555'; for (let i = 0; i < 60; i++) { try { await fetch(at); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
    Object.assign(process.env, { STORAGE_PROVIDER: 's3', S3_ENDPOINT: at, S3_BUCKET: 'hkphotos', S3_ACCESS_KEY_ID: 'a', S3_SECRET_ACCESS_KEY: 'b', S3_PUBLIC_URL: `${at}/hkphotos` }); const { CreateBucketCommand, PutBucketAclCommand, S3Client } = await import('@aws-sdk/client-s3'), c = new S3Client({ region: 'us-east-1', endpoint: at, credentials: { accessKeyId: 'a', secretAccessKey: 'b' }, forcePathStyle: true }); await c.send(new CreateBucketCommand({ Bucket: 'hkphotos', ACL: 'public-read' })); void PutBucketAclCommand
    const H = await import('./helpers.ts'); await H.reset(); const { checkStorage, storage } = await import('../src/providers/storage.ts'), { moveFiles } = await import('../scripts/move-photos.ts'), sharp = (await import('sharp')).default, A = await H.user(); assert.match(await checkStorage(), /removed a test file/)
    const f = new FormData(); f.set('file', new Blob([await sharp({ create: { width: 600, height: 400, channels: 3, background: 'red' } }).jpeg().toBuffer()]), 'a.jpg'); const m = await H.call('POST', '/media', f, { token: A.token }); assert.equal(m.status, 201, JSON.stringify(m.body)); const r = await fetch(m.body.url); assert.equal(r.headers.get('content-type'), 'image/webp'); assert.equal((await sharp(Buffer.from(await r.arrayBuffer())).metadata()).width, 600)
    const { mkdirSync, writeFileSync } = await import('node:fs'); mkdirSync('/tmp/hk-test-uploads/old', { recursive: true }); writeFileSync('/tmp/hk-test-uploads/old/x.webp', 'photo'); await H.db.media.create({ data: { key: 'old/x.webp', mime: 'image/webp', bytes: 5 } }); await H.db.media.create({ data: { key: 'old/lost.webp', mime: 'image/webp', bytes: 5 } }); const mv = await moveFiles('/tmp/hk-test-uploads'); assert.deepEqual([mv.copied, mv.missing.length], [1, 1]); assert.equal(await (await fetch(storage.url('old/x.webp'))).text(), 'photo'); assert.equal((await moveFiles('/tmp/hk-test-uploads')).copied, 0); assert.ok(readFileSync('/tmp/hk-test-uploads/old/x.webp'), 'the local copy is kept'); await H.close()
  } finally { s.kill() }
})
