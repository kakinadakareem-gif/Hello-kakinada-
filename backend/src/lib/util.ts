import { randomBytes } from 'node:crypto'
import { bad } from './errors.ts'
/* Indian mobiles only for accounts. Accepts 98765 43210, 098765…, +91 98765…; returns +91XXXXXXXXXX. */
export function parseMobile(v: string): string | null {
  const d = v.replace(/[^\d+]/g, '').replace(/^\+?91(?=[6-9]\d{9}$)/, '').replace(/^0(?=[6-9]\d{9}$)/, '')
  return /^[6-9]\d{9}$/.test(d) ? '+91' + d : null
}
export const mobile = (v: string) => { const m = parseMobile(v); if (!m) throw bad('INVALID_MOBILE', 'Enter a valid 10-digit Indian mobile number.'); return m }
/* Business phones may be landlines. */
export const parsePhone = (v: string) => { const m = parseMobile(v); if (m) return m; const d = v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0/, ''); return /^[1-9]\d{9}$/.test(d) ? '+91' + d : null }
export const maskPhone = (p: string) => p.slice(0, 5) + '•••••' + p.slice(-2)
export const maskEmail = (e: string) => e.replace(/^(.{1,2})[^@]*/, '$1•••')
export const slugify = (s: string) => s.normalize('NFKD').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || 'item'
export const suffix = () => randomBytes(3).toString('hex')
export async function uniqueSlug(base: string, taken: (s: string) => Promise<unknown>) { const b = slugify(base); if (!(await taken(b))) return b; for (;;) { const s = `${b}-${suffix()}`; if (!(await taken(s))) return s } }
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400_000)
export const inr = (p: number) => '₹' + (p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
/* The calendar day in India, as the database's DATE type wants it. */
export const istDay = (d = new Date()) => { const x = new Date(d.getTime() + 330 * 60_000); return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate())) }
export const istHour = (d = new Date()) => new Date(d.getTime() + 330 * 60_000).getUTCHours()
