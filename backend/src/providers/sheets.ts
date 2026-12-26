import { env } from '../config.ts'
import { appendRow, sheetIds } from './google.ts'
export type LeadRow = { id: string; date: string; listing: string; listingUrl: string; category: string; owner: string; type: string; name: string; phone: string; message: string; engagement: string; source: string }
export const LEAD_COLUMNS: (keyof LeadRow)[] = ['id', 'date', 'listing', 'listingUrl', 'category', 'owner', 'type', 'name', 'phone', 'message', 'engagement', 'source']
/* Both ways must be told by Google that the row was written before a lead counts as forwarded. Sending the same lead twice never adds a second row. */
export interface LeadForwarder { name: string; send(row: LeadRow): Promise<void>; check(): Promise<string> }
async function hook(body: object): Promise<any> {
  /* Apps Script answers every POST with a redirect to where the reply is; fetch follows it. */
  const r = await fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.LEAD_WEBHOOK_SECRET, ...body }), signal: AbortSignal.timeout(30_000) })
  const t = await r.text(); let j: any; try { j = JSON.parse(t) } catch { throw new Error(`The script did not answer with JSON (HTTP ${r.status}). Check that it is deployed for “Anyone”.`) }
  if (!r.ok || j.ok !== true) throw new Error(`The script refused the lead: ${j.error ?? `HTTP ${r.status}`}`)
  return j
}
const webhook: LeadForwarder = {
  name: 'webhook',
  async send(row) { const j = await hook({ action: 'lead', columns: LEAD_COLUMNS, row }); if (j.id !== row.id) throw new Error('The script confirmed a different lead') },
  async check() { const j = await hook({ action: 'ping' }); return `Connected to “${j.sheet ?? 'the sheet'}”` },
}
const sheets: LeadForwarder = {
  name: 'sheets',
  async send(row) { const ids = await sheetIds(); if (ids.has(row.id)) return; if (!ids.size) await appendRow(LEAD_COLUMNS); await appendRow(LEAD_COLUMNS.map((c) => row[c])) },
  async check() { return `Connected. The sheet has ${Math.max(0, (await sheetIds()).size - 1)} leads` },
}
export const forwarder: LeadForwarder | null = env.LEAD_FORWARD_PROVIDER === 'webhook' ? webhook : env.LEAD_FORWARD_PROVIDER === 'sheets' ? sheets : null
