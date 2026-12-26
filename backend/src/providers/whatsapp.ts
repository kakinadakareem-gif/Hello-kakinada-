import { randomBytes } from 'node:crypto'
import { env } from '../config.ts'
export class WaError extends Error { constructor(public code: string, message: string, public kind: 'transient' | 'permanent' | 'restricted') { super(message) } }
export type WaTemplateInfo = { name: string; language: string; category: string; status: string; quality?: string; body: string; variables: number }
export type WaAccount = { phone: string; name: string; quality: string; nameStatus?: string; limit: string }
export interface WhatsAppProvider {
  /* Sends a new template to Meta for review. Returns the status Meta gave it. */
  createTemplate(t: { name: string; language: string; category: string; body: string; examples: string[]; footer: string }): Promise<string>
  account(): Promise<WaAccount>
  sendTemplate(to: string, name: string, language: string, vars: string[]): Promise<string>
  templates(): Promise<WaTemplateInfo[]>
  /* Unique people reachable per rolling 24 hours, as Meta reports it. null = no limit; undefined = Meta did not say. */
  dailyLimit(): Promise<number | null | undefined>
}
const G = () => `${env.GRAPH_API}/${env.WHATSAPP_API_VERSION}`
async function graph(path: string, body?: object): Promise<any> {
  let r: globalThis.Response
  try { r = await fetch(/^https?:/.test(path) ? path : G() + path, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) }) }
  catch (e: any) { throw new WaError('NETWORK', e.message, 'transient') }
  const j: any = await r.json().catch(() => ({}))
  if (r.ok) return j
  const code = Number(j.error?.code), msg = j.error?.error_data?.details ?? j.error?.message ?? `HTTP ${r.status}`
  /* 130429/131056/80007/4: throughput. 368/131031/131048/190/132015/132016: account, quality or template trouble that should stop the campaign. */
  const kind = [130429, 131056, 80007, 4, 1, 2, 131000, 131016].includes(code) || r.status >= 500 ? 'transient' : [368, 131031, 131048, 190, 10, 200, 132015, 132016, 132001, 131042].includes(code) ? 'restricted' : 'permanent'
  throw new WaError(String(code || r.status), msg, kind)
}
const meta: WhatsAppProvider = {
  async createTemplate(t) {
    const j = await graph(`/${env.WHATSAPP_BUSINESS_ACCOUNT_ID}/message_templates`, { name: t.name, language: t.language, category: t.category, components: [{ type: 'BODY', text: t.body, ...(t.examples.length && { example: { body_text: [t.examples] } }) }, { type: 'FOOTER', text: t.footer }] })
    return j.status ?? 'PENDING'
  },
  async account() {
    const j = await graph(`/${env.WHATSAPP_PHONE_NUMBER_ID}?fields=display_phone_number,verified_name,quality_rating,name_status,whatsapp_business_manager_messaging_limit`)
    return { phone: j.display_phone_number ?? '', name: j.verified_name ?? '', quality: j.quality_rating ?? 'Not reported', nameStatus: j.name_status, limit: j.whatsapp_business_manager_messaging_limit ?? 'Not reported' }
  },
  async sendTemplate(to, name, language, vars) {
    const j = await graph(`/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, { messaging_product: 'whatsapp', to: to.replace('+', ''), type: 'template', template: { name, language: { code: language }, ...(vars.length && { components: [{ type: 'body', parameters: vars.map((text) => ({ type: 'text', text })) }] }) } })
    return j.messages[0].id
  },
  async templates() {
    const out: WaTemplateInfo[] = []; let url: string | undefined = `/${env.WHATSAPP_BUSINESS_ACCOUNT_ID}/message_templates?fields=name,language,category,status,quality_score,components&limit=100`
    while (url) { const j: any = await graph(url); for (const t of j.data) { const body = t.components?.find((c: any) => c.type === 'BODY')?.text ?? ''; out.push({ name: t.name, language: t.language, category: t.category, status: t.status, quality: t.quality_score?.score, body, variables: new Set(body.match(/\{\{\d+\}\}/g)).size }) } url = j.paging?.next }
    return out
  },
  async dailyLimit() {
    const j = await graph(`/${env.WHATSAPP_PHONE_NUMBER_ID}?fields=whatsapp_business_manager_messaging_limit`)
    const t = String(j.whatsapp_business_manager_messaging_limit ?? ''); if (/UNLIMITED/i.test(t)) return null
    const m = t.match(/(\d+)(K?)$/i); return m ? Number(m[1]) * (m[2] ? 1000 : 1) : undefined
  },
}
export const mockWa = { sent: [] as { to: string; name: string; vars: string[]; id: string }[], limit: 250 as number | null | undefined, fail: null as null | ((to: string) => WaError | null) }
const made: WaTemplateInfo[] = []
const mock: WhatsAppProvider = {
  async createTemplate(t) { made.push({ name: t.name, language: t.language, category: t.category, status: 'PENDING', body: t.body, variables: t.examples.length }); return 'PENDING' },
  async account() { return { phone: 'Stand-in number', name: 'Development', quality: 'GREEN', limit: 'TIER_250' } },
  async sendTemplate(to, name, _l, vars) { const e = mockWa.fail?.(to); if (e) throw e; const id = 'wamid.mock' + randomBytes(8).toString('hex'); mockWa.sent.push({ to, name, vars, id }); return id },
  async templates() { return [...made,
    { name: 'weekly_jobs', language: 'en', category: 'MARKETING', status: 'APPROVED', quality: 'GREEN', body: 'Hello {{1}}, new jobs in Kakinada this week: {{2}}. Reply STOP to unsubscribe.', variables: 2 },
    { name: 'local_event', language: 'en', category: 'MARKETING', status: 'APPROVED', quality: 'GREEN', body: 'Hello {{1}}, happening in Kakinada: {{2}}. Reply STOP to unsubscribe.', variables: 2 },
    { name: 'festival_offer', language: 'en', category: 'MARKETING', status: 'PENDING', body: 'Hello {{1}}, offers near you: {{2}}. Reply STOP to unsubscribe.', variables: 2 }] },
  async dailyLimit() { return mockWa.limit },
}
export const whatsapp: WhatsAppProvider | null = env.WHATSAPP_PROVIDER === 'meta' ? meta : env.WHATSAPP_PROVIDER === 'mock' ? mock : null
