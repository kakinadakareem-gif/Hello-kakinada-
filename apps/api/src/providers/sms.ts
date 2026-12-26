import { env } from '../config.ts'
export interface SmsProvider { sendOtp(mobile: string, code: string): Promise<void> }
export const outbox: { mobile: string; code: string }[] = []
const consoleSms: SmsProvider = { async sendOtp(mobile, code) { outbox.push({ mobile, code }); if (env.NODE_ENV === 'development') console.log(`[dev SMS] ${mobile}: ${code}`) } }
const msg91: SmsProvider = {
  async sendOtp(mobile, code) {
    const r = await fetch('https://control.msg91.com/api/v5/flow', { method: 'POST', headers: { authkey: env.MSG91_AUTH_KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ template_id: env.MSG91_OTP_TEMPLATE_ID, short_url: '0', recipients: [{ mobiles: mobile.replace('+', ''), otp: code }] }) })
    const j: any = await r.json().catch(() => ({}))
    if (!r.ok || j.type === 'error') throw new Error(`MSG91 refused the message (${r.status}): ${j.message ?? 'no details'}`)
  },
}
export const sms: SmsProvider = env.OTP_PROVIDER === 'msg91' ? msg91 : consoleSms
