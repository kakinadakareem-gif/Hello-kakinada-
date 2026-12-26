import { env } from '../config.ts'
/* Returns the company's own id for the message, so its delivery report can be matched later. */
export interface SmsProvider { sendOtp(mobile: string, code: string): Promise<string | null> }
export const outbox: { mobile: string; code: string }[] = []
const consoleSms: SmsProvider = { async sendOtp(mobile, code) { outbox.push({ mobile, code }); if (env.NODE_ENV === 'development') console.log(`[dev SMS] ${mobile}: ${code}`); return null } }
const msg91: SmsProvider = {
  async sendOtp(mobile, code) {
    const r = await fetch(`${env.MSG91_API}/flow`, { method: 'POST', headers: { authkey: env.MSG91_AUTH_KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ template_id: env.MSG91_OTP_TEMPLATE_ID, short_url: '0', recipients: [{ mobiles: mobile.replace('+', ''), otp: code }] }) })
    const j: any = await r.json().catch(() => ({}))
    if (!r.ok || j.type !== 'success') throw new Error(`MSG91 refused the message (${r.status}): ${j.message ?? 'no details'}`)
    return j.message ? String(j.message).slice(0, 80) : null
  },
}
export const sms: SmsProvider = env.OTP_PROVIDER === 'msg91' ? msg91 : consoleSms
