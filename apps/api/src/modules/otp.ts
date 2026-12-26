import type { Request } from 'express'
import type { OtpPurpose } from '../generated/enums.ts'
import { env } from '../config.ts'
import { db } from '../lib/db.ts'
import { hmac, otpCode, safeEqual, sha256, token } from '../lib/crypto.ts'
import { ApiError, bad } from '../lib/errors.ts'
import { hit } from '../lib/ratelimit.ts'
import { setting } from '../lib/settings.ts'
import { outbox, sms } from '../providers/sms.ts'
const hashCode = (id: string, code: string) => hmac(`${id}:${code}`)

export async function requestOtp(req: Request, mobile: string, purpose: OtpPurpose, send = true) {
  const cfg = await setting('otp')
  const recent = await db.otpChallenge.findMany({ where: { mobile, purpose, sendStatus: { not: 'FAILED' }, createdAt: { gt: new Date(Date.now() - 3600_000) } }, orderBy: { createdAt: 'desc' }, take: 10 })
  if (recent[0]) {
    const wait = cfg.resendSec[Math.min(recent.length - 1, cfg.resendSec.length - 1)], left = Math.ceil(wait - (Date.now() - recent[0].createdAt.getTime()) / 1000)
    if (left > 0) throw new ApiError(429, 'OTP_COOLDOWN', `Please wait ${left} seconds before asking for another code.`, { retryAfterSec: left })
  }
  await hit(`otp:ip:${req.ip}`, cfg.perIpHour, 3600)
  await hit(`otp:h:${mobile}`, cfg.perNumberHour, 3600, 'Too many codes were requested for this number. Try again in an hour.')
  await hit(`otp:d:${mobile}`, cfg.perNumberDay, 86400, 'Too many codes were requested for this number today.')
  await db.otpChallenge.updateMany({ where: { mobile, purpose, verifiedAt: null, expiresAt: { gt: new Date() } }, data: { expiresAt: new Date() } })
  const code = otpCode()
  const c = await db.otpChallenge.create({ data: { mobile, purpose, codeHash: '', expiresAt: new Date(Date.now() + cfg.expirySec * 1000), ip: req.ip?.slice(0, 64) } })
  await db.otpChallenge.update({ where: { id: c.id }, data: { codeHash: hashCode(c.id, code) } })
  if (send) {
    try { await sms.sendOtp(mobile, code); await db.otpChallenge.update({ where: { id: c.id }, data: { sendStatus: 'SENT' } }) }
    catch (e: any) {
      console.error('OTP send failed:', e.message)
      await db.otpChallenge.update({ where: { id: c.id }, data: { sendStatus: 'FAILED', expiresAt: new Date() } })
      throw new ApiError(502, 'SMS_FAILED', 'We could not send the code just now. Please try again.')
    }
  }
  return { challengeId: c.id, expiresInSec: cfg.expirySec, resendInSec: cfg.resendSec[Math.min(recent.length, cfg.resendSec.length - 1)], ...(env.NODE_ENV === 'development' && env.OTP_PROVIDER === 'console' && send && { devCode: outbox.at(-1)!.code }) }
}
export async function verifyOtp(challengeId: string, code: string) {
  const { maxAttempts } = await setting('otp')
  /* Count the attempt before comparing, so parallel guesses cannot exceed the limit. */
  const n = await db.otpChallenge.updateMany({ where: { id: challengeId, verifiedAt: null, expiresAt: { gt: new Date() }, attempts: { lt: maxAttempts } }, data: { attempts: { increment: 1 } } })
  if (!n.count) throw bad('OTP_EXPIRED', 'This code has expired or was tried too many times. Please ask for a new one.')
  const c = await db.otpChallenge.findUniqueOrThrow({ where: { id: challengeId } })
  if (!safeEqual(c.codeHash, hashCode(c.id, code))) throw bad('OTP_WRONG', 'That code is not correct.', { attemptsLeft: Math.max(0, maxAttempts - c.attempts) })
  const ticket = token()
  const done = await db.otpChallenge.updateMany({ where: { id: c.id, verifiedAt: null }, data: { verifiedAt: new Date(), ticketHash: sha256(ticket) } })
  if (!done.count) throw bad('OTP_EXPIRED', 'This code was already used.')
  return { ticket, mobile: c.mobile, purpose: c.purpose }
}
export async function useTicket(ticket: string, purpose: OtpPurpose, consume = true) {
  const where = { ticketHash: sha256(ticket), purpose, consumedAt: null, verifiedAt: { gt: new Date(Date.now() - 15 * 60_000) } }
  const c = await db.otpChallenge.findFirst({ where })
  if (!c || (consume && !(await db.otpChallenge.updateMany({ where: { ...where, id: c.id }, data: { consumedAt: new Date() } })).count)) throw bad('MOBILE_NOT_VERIFIED', 'Please verify your mobile number first.')
  return c.mobile
}
