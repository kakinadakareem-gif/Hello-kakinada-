import { GoogleAuth } from 'google-auth-library'
import { env } from '../config.ts'
/* One service account serves Google Sheets and Google Analytics. The key may be pasted as JSON or as base64. */
let auth: GoogleAuth | null = null
async function google(url: string, body?: object): Promise<any> {
  if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is empty')
  if (!auth) { const raw = env.GOOGLE_SERVICE_ACCOUNT_JSON.trim(), credentials = JSON.parse(raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString()); auth = new GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/analytics.readonly'] }) }
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${await auth.getAccessToken()}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000) })
  const j: any = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Google: ${j.error?.message ?? r.status}`)
  return j
}
const sheet = () => `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(env.GOOGLE_SHEET_ID)}/values/`
const tab = (range: string) => encodeURIComponent(`'${env.GOOGLE_SHEET_TAB.replace(/'/g, "''")}'!${range}`)
export const sheetIds = async () => new Set<string>(((await google(sheet() + tab('A:A'))).values ?? []).map((r: string[]) => r[0]))
/* RAW keeps a name like =HYPERLINK(…) as plain text. */
export const appendRow = async (row: string[]) => { const j = await google(`${sheet()}${tab('A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { values: [row] }); if (j.updates?.updatedRows !== 1) throw new Error('Google Sheets did not confirm the new row') }

/* Website visitors come only from Google Analytics. null = not connected, which the admin panel shows as such and never as zero. */
let cache: { key: string; at: number; value: any } | null = null
export async function visitors(days: number, fresh = false) {
  if (!env.GA4_PROPERTY_ID) return null
  const key = String(days); if (!fresh && cache?.key === key && Date.now() - cache.at < 600_000) return cache.value
  const j = await google(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(env.GA4_PROPERTY_ID)}:runReport`, { dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }] })
  const v = (j.rows?.[0]?.metricValues ?? []).map((x: any) => Number(x.value)), value = { source: 'Google Analytics 4', visitors: v[0] ?? 0, sessions: v[1] ?? 0, pageViews: v[2] ?? 0 }
  cache = { key, at: Date.now(), value }; return value
}
