import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import bcrypt from 'bcryptjs'
import { env } from '../config.ts'
const sc = promisify(scrypt) as (p: string, s: Buffer, l: number, o: object) => Promise<Buffer>
const P = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
export const token = () => randomBytes(32).toString('base64url')
export const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')
export const hmac = (v: string | Buffer, key = env.APP_SECRET) => createHmac('sha256', key).update(v).digest('hex')
export const otpCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')
export const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

export async function hashPassword(p: string) { const salt = randomBytes(16); return `scrypt$${salt.toString('base64')}$${(await sc(p, salt, 32, P)).toString('base64')}` }

/* WordPress "portable" hashes ($P$), so imported users keep their passwords. */
function phpass(password: string, stored: string) {
  const A = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  const log2 = A.indexOf(stored[3]); if (log2 < 7 || log2 > 30) return false
  const pw = Buffer.from(password)
  let h = createHash('md5').update(stored.slice(4, 12)).update(pw).digest()
  for (let n = 1 << log2; n; n--) h = createHash('md5').update(h).update(pw).digest()
  let out = '', i = 0
  do { let v = h[i++]; out += A[v & 63]; if (i < 16) v |= h[i] << 8; out += A[(v >> 6) & 63]; if (i++ >= 16) break; if (i < 16) v |= h[i] << 16; out += A[(v >> 12) & 63]; if (i++ >= 16) break; out += A[(v >> 18) & 63] } while (i < 16)
  return safeEqual(stored.slice(0, 12) + out, stored)
}
/* ok: password matches; upgrade: stored in an old format and should be rehashed. */
export async function verifyPassword(p: string, stored: string | null): Promise<{ ok: boolean; upgrade: boolean }> {
  if (!stored) { await hashPassword(p); return { ok: false, upgrade: false } }
  if (stored.startsWith('scrypt$')) { const [, s, h] = stored.split('$'); return { ok: timingSafeEqual(await sc(p, Buffer.from(s, 'base64'), 32, P), Buffer.from(h, 'base64')), upgrade: false } }
  if (stored.startsWith('$P$') || stored.startsWith('$H$')) return { ok: phpass(p, stored), upgrade: true }
  if (stored.startsWith('$wp$2')) { const pre = createHmac('sha384', 'wp-sha384').update(p.trim()).digest('base64'); return { ok: await bcrypt.compare(pre, stored.slice(3)), upgrade: true } }
  if (stored.startsWith('$2')) return { ok: await bcrypt.compare(p, stored), upgrade: true }
  return { ok: false, upgrade: false }
}
