import ExcelJS from 'exceljs'
import { z } from 'zod'
import type { Prisma } from '../generated/client.ts'
import type { WaCategory } from '../generated/enums.ts'
import { env } from '../config.ts'
import { audit } from '../lib/audit.ts'
import { hmac, safeEqual, sha256 } from '../lib/crypto.ts'
import { db, json } from '../lib/db.ts'
import { ApiError, bad, conflict, notFound } from '../lib/errors.ts'
import { api, Page, paged, route, skip } from '../lib/http.ts'
import { notifyStaff } from '../lib/notify.ts'
import { setting } from '../lib/settings.ts'
import { addDays, istHour, maskPhone, parseMobile } from '../lib/util.ts'
import { WaError, whatsapp } from '../providers/whatsapp.ts'
import { single } from './listings.ts'

export const WA_CATEGORIES: Record<WaCategory, string> = { JOBS: 'Jobs and Career Updates', BUSINESS_PROMOTIONS: 'Business Promotions', GOVERNMENT_AWARENESS: 'Government and Public Awareness', EVENTS_LOCAL: 'Events and Local Updates', EMERGENCY: 'Emergency and Important Alerts' }
const CATS = Object.keys(WA_CATEGORIES) as [WaCategory, ...WaCategory[]]
const wa = () => { if (!whatsapp) throw new ApiError(503, 'WHATSAPP_OFF', 'WhatsApp is not connected yet.'); return whatsapp }

/* Creates the contact card for an account. It grants no consent of any kind. */
export async function linkContact(userId: string) {
  const u = await db.user.findUnique({ where: { id: userId }, include: { primaryProfileType: true } }); if (!u?.mobile || !u.mobileVerifiedAt) return
  const d = { name: u.name, profileKey: u.primaryProfileType?.key, locationId: u.locationId }
  await db.waContact.updateMany({ where: { userId, phone: { not: u.mobile } }, data: { userId: null } })
  await db.waContact.upsert({ where: { phone: u.mobile }, create: { phone: u.mobile, userId, source: 'account', ...d }, update: { userId, ...d } })
}
export async function currentConsent(contactId: string) { const rows = await db.waConsent.findMany({ where: { contactId }, orderBy: { seq: 'desc' }, include: { version: true } }); return new Map(CATS.map((c) => [c, rows.find((r) => r.category === c)])) }
const latestVersions = async () => { const v = await db.waConsentVersion.findMany({ orderBy: { version: 'desc' } }); return new Map(CATS.map((c) => [c, v.find((x) => x.category === c)])) }

route('get', '/me/whatsapp', { tag: 'whatsapp', summary: 'My WhatsApp choices, with the exact wording', access: 'user', async handler({ user }) {
  await linkContact(user.id); const c = await db.waContact.findUnique({ where: { userId: user.id } }), cur = c ? await currentConsent(c.id) : new Map(), v = await latestVersions(), sup = user.mobile ? await db.waSuppression.findUnique({ where: { phone: user.mobile } }) : null
  return { phone: user.mobile, stopped: !!sup, categories: CATS.map((k) => ({ category: k, name: WA_CATEGORIES[k], wording: v.get(k)?.wording, versionId: v.get(k)?.id, granted: !sup && !!cur.get(k)?.granted, changedAt: cur.get(k)?.createdAt ?? null })) }
} })
route('put', '/me/whatsapp', { tag: 'whatsapp', summary: 'Opt in to or out of categories; each is recorded separately', access: 'user', body: z.object({ source: z.enum(['web', 'android', 'ios']).default('web'), choices: z.array(z.object({ category: z.enum(CATS), granted: z.boolean(), versionId: z.string().optional() })).min(1).max(5) }), async handler({ body, user }) {
  await linkContact(user.id); const c = await db.waContact.findUnique({ where: { userId: user.id } }); if (!c) throw bad('NO_MOBILE', 'Verify your mobile number first.')
  const v = await latestVersions(), cur = await currentConsent(c.id), stopped = !!(await db.waSuppression.findUnique({ where: { phone: c.phone } }))
  for (const x of body.choices) if (x.granted && x.versionId !== v.get(x.category)?.id) throw conflict('WORDING_CHANGED', 'The wording has changed. Please read it again and choose.')
  await db.$transaction(async (tx) => {
    /* Opting back in after STOP lifts the block, but only the categories chosen now stay on. */
    if (stopped && body.choices.some((x) => x.granted)) { await tx.waSuppression.delete({ where: { phone: c.phone } }); for (const k of CATS) if (cur.get(k)?.granted && !body.choices.some((x) => x.category === k && x.granted)) await tx.waConsent.create({ data: { contactId: c.id, category: k, granted: false, source: 'resubscribe' } }) }
    for (const x of body.choices) if (stopped ? x.granted || cur.get(x.category)?.granted : !!cur.get(x.category)?.granted !== x.granted) await tx.waConsent.create({ data: { contactId: c.id, category: x.category, granted: x.granted, source: body.source, versionId: x.granted ? x.versionId : null, evidence: x.granted ? `Signed-in user ${user.id}, mobile verified ${user.mobileVerifiedAt?.toISOString()}` : null } })
  })
} })

export async function suppress(phone: string, reason: string, source: string) {
  await db.waSuppression.createMany({ data: [{ phone, reason, source }], skipDuplicates: true })
  const c = await db.waContact.findUnique({ where: { phone } }); if (!c) return
  const cur = await currentConsent(c.id); for (const k of CATS) if (cur.get(k)?.granted) await db.waConsent.create({ data: { contactId: c.id, category: k, granted: false, source, evidence: reason } })
  await db.waRecipient.updateMany({ where: { contactId: c.id, status: 'QUEUED' }, data: { status: 'SKIPPED', error: 'Opted out' } })
}

// ───────────── Audience ─────────────
const Audience = z.object({ listIds: z.array(z.string()).default([]), profileKeys: z.array(z.string()).default([]), locationIds: z.array(z.string()).default([]) })
const CampaignIn = z.object({ name: z.string().trim().min(3).max(120), category: z.enum(CATS), templateId: z.string(), variables: z.array(z.string().trim().min(1).max(300)).max(10).default([]), audience: Audience, scheduledAt: z.coerce.date().nullish() })
const matches = (a: z.infer<typeof Audience>): Prisma.WaContactWhereInput => ({ ...(a.listIds.length && { lists: { some: { listId: { in: a.listIds } } } }), ...(a.profileKeys.length && { OR: [{ profileKey: { in: a.profileKeys } }, { user: { extraProfiles: { some: { profileType: { key: { in: a.profileKeys } } } } } }] }), ...(a.locationIds.length && { locationId: { in: a.locationIds } }) })
/* Whatever the filters select, only people with a current, evidenced opt-in for this exact category and no opt-out remain. */
export async function resolveAudience(a: z.infer<typeof Audience>, category: WaCategory) {
  /* Choosing a mandal or district includes every place inside it. */
  if (a.locationIds.length) { const all = [...a.locationIds]; let level = all; while (level.length) { level = (await db.location.findMany({ where: { parentId: { in: level } }, select: { id: true } })).map((x) => x.id).filter((x) => !all.includes(x)); all.push(...level) } a = { ...a, locationIds: all } }
  const cfg = await setting('whatsapp'), since = addDays(new Date(), -7), eligible: string[] = [], ex = { noConsent: 0, optedOut: 0, frequencyCap: 0 }; let selected = 0, cursor: string | undefined
  for (;;) {
    const rows = await db.waContact.findMany({ where: matches(a), orderBy: { id: 'asc' }, take: 1000, ...(cursor && { skip: 1, cursor: { id: cursor } }), select: { id: true, phone: true } }); if (!rows.length) break
    cursor = rows.at(-1)!.id; selected += rows.length; const ids = rows.map((r) => r.id)
    const [cons, sup, recent] = await Promise.all([db.waConsent.findMany({ where: { contactId: { in: ids }, category }, orderBy: { seq: 'asc' }, select: { contactId: true, granted: true, evidence: true } }), db.waSuppression.findMany({ where: { phone: { in: rows.map((r) => r.phone) } } }), db.waRecipient.groupBy({ by: ['contactId'], where: { contactId: { in: ids }, submittedAt: { gt: since } }, _count: true })])
    const state = new Map(cons.map((c) => [c.contactId, c.granted && !!c.evidence])), stop = new Set(sup.map((s) => s.phone)), sent = new Map(recent.map((r) => [r.contactId, r._count]))
    for (const r of rows) if (stop.has(r.phone)) ex.optedOut++; else if (!state.get(r.id)) ex.noConsent++; else if (category !== 'EMERGENCY' && (sent.get(r.id) ?? 0) >= cfg.maxPerContact7Days) ex.frequencyCap++; else eligible.push(r.id)
  }
  return { selected, eligible, excluded: ex }
}
async function check(b: z.infer<typeof CampaignIn>, forSending = false) {
  const t = await db.waTemplate.findUnique({ where: { id: b.templateId } }); if (!t) throw bad('TEMPLATE', 'Choose a template.')
  if (t.variables !== b.variables.length) throw new ApiError(422, 'VALIDATION', `This template needs ${t.variables} values.`, { fields: { variables: `Enter ${t.variables} values.` } })
  if (forSending && t.status !== 'APPROVED') throw conflict('TEMPLATE_NOT_APPROVED', `Meta has not approved this template (status: ${t.status}).`)
  return t
}
const isQuiet = (h: number, s: number, e: number) => (s > e ? h >= s || h < e : h >= s && h < e)

// ───────────── Admin: contacts ─────────────
const T = 'admin whatsapp'
route('get', '/admin/wa/contacts', { tag: T, summary: 'Contacts and their consent', access: 'whatsapp.contacts', query: Page.extend({ q: z.string().optional(), listId: z.string().optional() }), async handler({ query: q }) { const where: Prisma.WaContactWhereInput = { ...(q.q && { OR: [{ phone: { contains: q.q } }, { name: { contains: q.q } }] }), ...(q.listId && { lists: { some: { listId: q.listId } } }) }; const [i, t] = await Promise.all([db.waContact.findMany({ where, orderBy: { createdAt: 'desc' }, ...skip(q), include: { consents: { orderBy: { seq: 'desc' } } } }), db.waContact.count({ where })]); const sup = new Set((await db.waSuppression.findMany({ where: { phone: { in: i.map((x) => x.phone) } } })).map((s) => s.phone)); return paged(i.map(({ consents, ...c }) => ({ ...c, stopped: sup.has(c.phone), consents: CATS.filter((k) => consents.find((x) => x.category === k)?.granted) })), t, q) } })
route('get', '/admin/wa/contacts/:id/history', { tag: T, summary: 'Full consent history of one contact', access: 'whatsapp.contacts', handler: ({ params }) => db.waConsent.findMany({ where: { contactId: params.id }, orderBy: { seq: 'desc' }, include: { version: true } }) })
route('post', '/admin/wa/contacts', { tag: T, summary: 'Add a contact by hand (no consent is given)', access: 'whatsapp.contacts', body: z.object({ phone: z.string(), name: z.string().trim().max(100).optional() }), async handler({ req, body }) { const phone = parseMobile(body.phone); if (!phone) throw bad('INVALID_MOBILE', 'Enter a valid Indian mobile number.'); if (await db.waContact.findUnique({ where: { phone } })) throw conflict('EXISTS', 'This contact already exists.'); const c = await db.waContact.create({ data: { phone, name: body.name, source: 'manual' } }); await audit(req, 'wa.contact.create', 'WaContact', c.id); return c } })
route('post', '/admin/wa/suppress', { tag: T, summary: 'Block a number from all campaigns', access: 'whatsapp.contacts', body: z.object({ phone: z.string(), reason: z.string().trim().min(3).max(40) }), async handler({ req, body }) { const p = parseMobile(body.phone); if (!p) throw bad('INVALID_MOBILE', 'Enter a valid Indian mobile number.'); await suppress(p, body.reason, 'admin'); await audit(req, 'wa.suppress', 'WaSuppression', p) } })
route('get', '/admin/wa/lists', { tag: T, summary: 'Saved lists', access: 'admin', handler: () => db.waList.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { members: true } } } }) })
export async function readRows(buf: Buffer, name: string, needs: string | null = 'phone'): Promise<Record<string, string>[]> {
  const clean = (h: string) => h.replace(/^\ufeff/, '').trim().toLowerCase(); let grid: string[][] = []
  if (/\.xlsx$/i.test(name)) { const w = new ExcelJS.Workbook(); try { await w.xlsx.load(buf as any) } catch { throw bad('BAD_FILE', 'This Excel file could not be read.') } w.worksheets[0]?.eachRow((r) => { const o: string[] = []; r.eachCell({ includeEmpty: true }, (c, n) => { o[n - 1] = String(c.text ?? c.value ?? '') }); grid.push(o) }) }
  else if (/\.csv$/i.test(name)) { let cell = '', row: string[] = [], q = false; const s = buf.toString('utf8'); for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c } else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = '' } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); grid.push(row); row = []; cell = '' } else cell += c } if (cell || row.length) { row.push(cell); grid.push(row) } }
  else throw bad('BAD_FILE', 'Upload a .csv or .xlsx file.')
  const [h, ...rest] = grid.filter((r) => r.some((c) => c?.trim())); if (!h) throw bad('EMPTY', 'The file is empty.'); const heads = h.map((x) => clean(x ?? ''))
  if (needs && !heads.includes(needs)) throw bad('NO_PHONE', 'The first row needs a column called “phone”.')
  return rest.map((r) => Object.fromEntries(heads.map((k, i) => [k, (r[i] ?? '').trim()])))
}
route('post', '/admin/wa/import', { tag: T, summary: 'Import contacts from CSV or Excel', access: 'whatsapp.contacts', multipart: true, before: [single], async handler({ req, user }) {
  if (!req.file) throw bad('NO_FILE', 'Choose a file.'); const rows = await readRows(req.file.buffer, req.file.originalname), listName = String(req.body?.listName ?? '').trim()
  const seen = new Map<string, { phone: string; name?: string; opt?: { cats: WaCategory[]; evidence: string; date: Date } }>(), errors: { row: number; value: string; reason: string }[] = []; let duplicates = 0, invalid = 0
  rows.forEach((r, i) => {
    const phone = parseMobile(r.phone ?? ''); if (!phone) { invalid++; if (errors.length < 200) errors.push({ row: i + 2, value: r.phone, reason: 'Not a valid Indian mobile number' }); return } if (seen.has(phone)) { duplicates++; return }
    /* An uploaded number is only a contact. It becomes an opt-in when the row says what was agreed to, how and when. */
    const cats = (r.consent_categories ?? '').split(/[;|]/).map((x) => x.trim().toUpperCase()).filter(Boolean), date = new Date(r.consent_date ?? ''); let o
    if (cats.length) { if (cats.some((c) => !CATS.includes(c as WaCategory)) || !r.consent_evidence || isNaN(+date) || date > new Date()) { if (errors.length < 200) errors.push({ row: i + 2, value: r.phone, reason: 'Imported without consent: valid categories, consent_evidence and consent_date are all needed' }) } else o = { cats: cats as WaCategory[], evidence: r.consent_evidence, date } }
    seen.set(phone, { phone, name: r.name || undefined, opt: o })
  })
  const all = [...seen.values()]; let created = 0; const list = listName ? await db.waList.upsert({ where: { name: listName }, create: { name: listName }, update: {} }) : null
  for (let i = 0; i < all.length; i += 1000) {
    const part = all.slice(i, i + 1000); created += (await db.waContact.createMany({ data: part.map((p) => ({ phone: p.phone, name: p.name, source: 'import' })), skipDuplicates: true })).count
    const ids = new Map((await db.waContact.findMany({ where: { phone: { in: part.map((p) => p.phone) } }, select: { id: true, phone: true, consents: { select: { category: true } } } })).map((c) => [c.phone, c]))
    if (list) await db.waListMember.createMany({ data: part.map((p) => ({ listId: list.id, contactId: ids.get(p.phone)!.id })), skipDuplicates: true })
    /* A file never overrides a choice the person has already made. */
    const cons = part.flatMap((p) => (p.opt?.cats ?? []).filter((c) => !ids.get(p.phone)!.consents.some((x) => x.category === c)).map((category) => ({ contactId: ids.get(p.phone)!.id, category, granted: true, source: 'import', evidence: `${p.opt!.evidence} (${p.opt!.date.toISOString().slice(0, 10)}), file ${req.file!.originalname}` }))); if (cons.length) await db.waConsent.createMany({ data: cons })
  }
  const r = await db.waImport.create({ data: { fileName: req.file.originalname.slice(0, 180), total: rows.length, created, existing: all.length - created, duplicates, invalid, errors, actorId: user.id } }); await audit(req, 'wa.import', 'WaImport', r.id, { total: rows.length, created }); return r
} })
route('get', '/admin/wa/consent-versions', { tag: T, summary: 'Consent wording, all versions', access: 'admin', handler: () => db.waConsentVersion.findMany({ orderBy: [{ category: 'asc' }, { version: 'desc' }] }) })
route('post', '/admin/wa/consent-versions', { tag: T, summary: 'Publish new consent wording', access: 'whatsapp.approve', body: z.object({ category: z.enum(CATS), wording: z.string().trim().min(20) }), async handler({ req, body }) { const v = await db.waConsentVersion.create({ data: { ...body, version: ((await db.waConsentVersion.aggregate({ where: { category: body.category }, _max: { version: true } }))._max.version ?? 0) + 1 } }); await audit(req, 'wa.wording', 'WaConsentVersion', v.id); return v } })

// ───────────── Admin: templates and campaigns ─────────────
export async function syncTemplates() {
  for (const t of await wa().templates()) await db.waTemplate.upsert({ where: { name_language: { name: t.name, language: t.language } }, create: t, update: { ...t, syncedAt: new Date() } })
  for (const c of await db.waCampaign.findMany({ where: { status: { in: ['RUNNING', 'SCHEDULED'] }, template: { status: { not: 'APPROVED' } } } })) await pause(c.id, 'Meta paused or withdrew this template')
  for (const c of await db.waCampaign.findMany({ where: { status: { in: ['RUNNING', 'SCHEDULED'] }, template: { quality: 'RED' } } })) await pause(c.id, 'Meta rates this template as low quality: people are blocking or reporting it')
}
export async function pause(id: string, reason: string) { if ((await db.waCampaign.updateMany({ where: { id, status: { in: ['RUNNING', 'SCHEDULED'] } }, data: { status: 'PAUSED', pauseReason: reason } })).count) await db.auditLog.create({ data: { action: 'wa.campaign.autopause', entity: 'WaCampaign', entityId: id, data: { reason } } }).then(() => notifyStaff('whatsapp.approve', { title: 'A WhatsApp campaign was paused', body: reason, dedupeKey: `wapause:${id}:${Math.floor(Date.now() / 60_000)}` })) }
route('get', '/admin/wa/templates', { tag: T, summary: 'Templates from Meta', access: 'admin', handler: () => db.waTemplate.findMany({ orderBy: { name: 'asc' } }) })
route('post', '/admin/wa/templates/sync', { tag: T, summary: 'Refresh templates from Meta', access: 'whatsapp.campaigns', async handler() { await syncTemplates(); return db.waTemplate.findMany({ orderBy: { name: 'asc' } }) } })
route('post', '/admin/wa/templates', { tag: T, summary: 'Send a new template to Meta for review', access: 'whatsapp.campaigns', status: 201, body: z.object({ name: z.string().regex(/^[a-z0-9_]{3,120}$/, 'Use small letters, numbers and _ only.'), language: z.enum(['en', 'en_US', 'te']).default('en'), category: z.enum(['MARKETING', 'UTILITY']), body: z.string().trim().min(10).max(1024), examples: z.array(z.string().trim().min(1)).max(10).default([]) }), async handler({ req, body }) {
  const used = [...new Set([...body.body.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1])))].sort((a, b) => a - b); if (used.some((n, i) => n !== i + 1)) throw new ApiError(422, 'VALIDATION', 'Number the values {{1}}, {{2}} and so on.', { fields: { body: 'Number the values {{1}}, {{2}} and so on.' } })
  if (used.length !== body.examples.length) throw new ApiError(422, 'VALIDATION', 'Meta needs one example for each value.', { fields: { examples: `Give ${used.length} examples.` } })
  if (await db.waTemplate.findUnique({ where: { name_language: { name: body.name, language: body.language } } })) throw conflict('EXISTS', 'A template with this name already exists.')
  /* Every template carries the way out, whoever wrote it. */
  let status; try { status = await wa().createTemplate({ ...body, footer: 'Reply STOP to unsubscribe' }) } catch (e: any) { if (e instanceof ApiError) throw e; throw new ApiError(502, 'META_REFUSED', e.message) }
  const t = await db.waTemplate.create({ data: { name: body.name, language: body.language, category: body.category, status, body: body.body, variables: used.length } }); await audit(req, 'wa.template.create', 'WaTemplate', t.id, { name: t.name }); return t
} })
route('get', '/admin/wa/account', { tag: T, summary: 'Quality rating, sending limit and this month’s use, as Meta and our records give them', access: 'admin', async handler() {
  const month = new Date(); month.setUTCDate(1); month.setUTCHours(0, 0, 0, 0); const day = new Date(Date.now() - 86400_000), s = await setting('whatsapp')
  const [byCat, unique, optOuts] = await Promise.all([db.$queryRaw<{ category: string; n: bigint }[]>`SELECT t.category, COUNT(*) n FROM WaRecipient r JOIN WaCampaign c ON c.id = r.campaignId JOIN WaTemplate t ON t.id = c.templateId WHERE r.submittedAt >= ${month} GROUP BY t.category`, db.waRecipient.findMany({ where: { submittedAt: { gt: day } }, distinct: ['contactId'], select: { contactId: true } }).then((x) => x.length), db.waSuppression.count({ where: { createdAt: { gte: month } } })])
  let account = null, error = null; if (whatsapp) try { account = await whatsapp.account() } catch (e: any) { error = e.message }
  return { connected: !!account, provider: env.WHATSAPP_PROVIDER, account, error, uniqueLast24h: unique, optOutsThisMonth: optOuts, submittedThisMonth: byCat.reduce((a, x) => a + Number(x.n), 0), estimatedCostPaise: Math.round(byCat.reduce((a, x) => a + Number(x.n) * (x.category === 'MARKETING' ? s.marketingPaise : s.utilityPaise), 0)) }
} })
route('post', '/admin/wa/campaigns/preview', { tag: T, summary: 'Count who would and would not receive it', access: 'whatsapp.campaigns', body: CampaignIn, async handler({ body }) { const t = await check(body), a = await resolveAudience(body.audience, body.category), c = await setting('whatsapp'); let limit: any; try { limit = await wa().dailyLimit() } catch { limit = undefined } return { selected: a.selected, eligible: a.eligible.length, excluded: a.excluded, message: t.body.replace(/\{\{(\d+)\}\}/g, (_, n) => body.variables[n - 1] ?? ''), estimatedCostPaise: Math.round(a.eligible.length * (t.category === 'MARKETING' ? c.marketingPaise : c.utilityPaise)), needsSecondApprover: a.eligible.length > c.highVolumeThreshold, dailyLimit: limit === undefined ? 'unknown' : limit ?? 'unlimited' } } })
route('post', '/admin/wa/campaigns', { tag: T, summary: 'Save a campaign draft', access: 'whatsapp.campaigns', status: 201, body: CampaignIn, async handler({ req, body, user }) { const t = await check(body); const c = await db.waCampaign.create({ data: { ...body, scheduledAt: body.scheduledAt ?? null, createdById: user.id, contentHash: sha256(`${t.name}|${t.language}|${body.variables.join('|')}`) } }); await audit(req, 'wa.campaign.create', 'WaCampaign', c.id); return c } })
const report = async (id: string) => { const g = await db.waRecipient.groupBy({ by: ['status'], where: { campaignId: id }, _count: true }), n = (s: string) => g.find((x) => x.status === s)?._count ?? 0; return { eligible: g.reduce((a, x) => a + x._count, 0), queued: n('QUEUED') + n('SENDING'), submitted: n('SUBMITTED') + n('DELIVERED') + n('READ'), delivered: n('DELIVERED') + n('READ'), read: n('READ'), failed: n('FAILED'), skipped: n('SKIPPED'), unknown: n('UNKNOWN') } }
route('get', '/admin/wa/campaigns', { tag: T, summary: 'All campaigns with results', access: 'admin', query: Page, async handler({ query: q }) { const [i, t] = await Promise.all([db.waCampaign.findMany({ orderBy: { createdAt: 'desc' }, ...skip(q), include: { template: true } }), db.waCampaign.count()]); return paged(await Promise.all(i.map(async (c) => ({ ...c, variables: json(c.variables, []), audience: json(c.audience, {}), excluded: json(c.excluded, null), report: await report(c.id) }))), t, q) } })
route('get', '/admin/wa/campaigns/:id', { tag: T, summary: 'One campaign with failures', access: 'admin', async handler({ params }) { const c = await db.waCampaign.findUnique({ where: { id: params.id }, include: { template: true } }); if (!c) throw notFound('Campaign'); const s = await setting('whatsapp'), r = await report(c.id); return { ...c, variables: json(c.variables, []), audience: json(c.audience, {}), excluded: json(c.excluded, null), report: r, estimatedCostPaise: Math.round(r.submitted * (c.template.category === 'MARKETING' ? s.marketingPaise : s.utilityPaise)), failures: (await db.waRecipient.findMany({ where: { campaignId: c.id, status: { in: ['FAILED', 'UNKNOWN'] } }, take: 50, include: { contact: { select: { phone: true } } } })).map((x) => ({ phone: maskPhone(x.contact.phone), code: x.errorCode, error: x.error })) } } })
route('post', '/admin/wa/campaigns/:id/test', { tag: T, summary: 'Send a test to a staff member’s own verified mobile', access: 'whatsapp.campaigns', body: z.object({ phone: z.string() }), async handler({ req, params, body }) { const c = await db.waCampaign.findUnique({ where: { id: params.id }, include: { template: true } }), phone = parseMobile(body.phone); if (!c) throw notFound('Campaign'); if (!phone || !(await db.user.findFirst({ where: { mobile: phone, adminRoleId: { not: null }, mobileVerifiedAt: { not: null } } }))) throw bad('NOT_STAFF', 'Tests can only go to the verified mobile of a staff member.'); if (c.template.status !== 'APPROVED') throw conflict('TEMPLATE_NOT_APPROVED', 'Meta has not approved this template.'); try { await wa().sendTemplate(phone, c.template.name, c.template.language, json<string[]>(c.variables, [])) } catch (e: any) { throw new ApiError(502, 'SEND_FAILED', e.message) } await audit(req, 'wa.campaign.test', 'WaCampaign', c.id) } })
route('post', '/admin/wa/campaigns/:id/submit', { tag: T, summary: 'Ask for approval', access: 'whatsapp.campaigns', async handler({ req, params }) { if (!(await db.waCampaign.updateMany({ where: { id: params.id, status: 'DRAFT' }, data: { status: 'PENDING_APPROVAL' } })).count) throw conflict('BAD_STATE', 'Only a draft can be submitted.'); await audit(req, 'wa.campaign.submit', 'WaCampaign', params.id) } })
route('post', '/admin/wa/campaigns/:id/approve', { tag: T, summary: 'Approve: fixes the audience and schedules sending', access: 'whatsapp.approve', async handler({ req, params, user }) {
  const c = await db.waCampaign.findUnique({ where: { id: params.id } }); if (!c || c.status !== 'PENDING_APPROVAL') throw conflict('BAD_STATE', 'This campaign is not waiting for approval.'); const cfg = await setting('whatsapp')
  await check({ ...c, variables: json(c.variables, []), audience: json(c.audience, {}) } as any, true)
  if (cfg.duplicateDays && (await db.waCampaign.findFirst({ where: { id: { not: c.id }, contentHash: c.contentHash, category: c.category, startedAt: { gt: addDays(new Date(), -cfg.duplicateDays) } } }))) throw conflict('DUPLICATE_CAMPAIGN', `The same message was sent within the last ${cfg.duplicateDays} days.`)
  const a = await resolveAudience(json(c.audience, { listIds: [], profileKeys: [], locationIds: [] }), c.category); if (!a.eligible.length) throw conflict('NO_AUDIENCE', 'Nobody in this audience has opted in to this category.')
  if ((a.eligible.length > cfg.highVolumeThreshold || c.category === 'EMERGENCY') && c.createdById === user.id) throw conflict('SECOND_APPROVER', c.category === 'EMERGENCY' ? 'Emergency alerts must be approved by a second person.' : 'Large campaigns must be approved by a second person.')
  if (!(await db.waCampaign.updateMany({ where: { id: c.id, status: 'PENDING_APPROVAL' }, data: { status: 'SCHEDULED', approvedById: user.id, scheduledAt: c.scheduledAt ?? new Date(), selected: a.selected, excluded: a.excluded } })).count) throw conflict('BAD_STATE', 'Someone else has just handled this campaign.')
  for (let i = 0; i < a.eligible.length; i += 1000) await db.waRecipient.createMany({ data: a.eligible.slice(i, i + 1000).map((contactId) => ({ campaignId: c.id, contactId })), skipDuplicates: true })
  await audit(req, 'wa.campaign.approve', 'WaCampaign', c.id, { eligible: a.eligible.length, excluded: a.excluded })
} })
route('post', '/admin/wa/campaigns/:id/control', { tag: T, summary: 'Pause, resume or cancel', access: 'whatsapp.campaigns', body: z.object({ action: z.enum(['pause', 'resume', 'cancel']), reason: z.string().optional() }), async handler({ req, params, body }) {
  if (body.action === 'resume') { if (!req.auth!.permissions.has('whatsapp.approve')) throw new ApiError(403, 'FORBIDDEN', 'Only an approver can resume a campaign.'); if (!body.reason || body.reason.trim().length < 5) throw new ApiError(422, 'VALIDATION', 'Explain why it is safe to resume.', { fields: { reason: 'Explain why it is safe to resume.' } }) }
  const [from, data] = { pause: [['RUNNING', 'SCHEDULED'], { status: 'PAUSED', pauseReason: body.reason ?? 'Paused by staff' }], resume: [['PAUSED'], { status: 'RUNNING', pauseReason: null }], cancel: [['DRAFT', 'PENDING_APPROVAL', 'SCHEDULED', 'RUNNING', 'PAUSED'], { status: 'CANCELLED', finishedAt: new Date() }] }[body.action] as any
  if (!(await db.waCampaign.updateMany({ where: { id: params.id, status: { in: from } }, data })).count) throw conflict('BAD_STATE', `This campaign cannot be ${body.action === 'cancel' ? 'cancelled' : body.action + 'd'} now.`)
  if (body.action === 'cancel') await db.waRecipient.updateMany({ where: { campaignId: params.id, status: 'QUEUED' }, data: { status: 'SKIPPED', error: 'Campaign cancelled' } }); await audit(req, `wa.campaign.${body.action}`, 'WaCampaign', params.id, body)
} })

// ───────────── Sending (run by the worker, one instance at a time) ─────────────
export async function sendTick(o: { ignoreQuietHours?: boolean } = {}): Promise<number> {
  if (!whatsapp) return 0; const cfg = await setting('whatsapp'), now = new Date()
  await db.waCampaign.updateMany({ where: { status: 'SCHEDULED', scheduledAt: { lte: now } }, data: { status: 'RUNNING', startedAt: now } })
  /* If the worker died between asking Meta to send and saving the answer, nobody knows whether it went. Never guess by sending again. */
  await db.waRecipient.updateMany({ where: { status: 'SENDING', nextAttemptAt: { lt: new Date(Date.now() - 300_000) } }, data: { status: 'UNKNOWN', error: 'The worker stopped before Meta’s answer was saved' } })
  const running = await db.waCampaign.findMany({ where: { status: 'RUNNING' }, include: { template: true }, orderBy: { startedAt: 'asc' } }); if (!running.length) return 0
  const quiet = !o.ignoreQuietHours && isQuiet(istHour(now), cfg.quietStartHour, cfg.quietEndHour); let limit: number | null | undefined; try { limit = await whatsapp.dailyLimit() } catch { limit = undefined }
  let sent = 0
  for (const c of running) {
    if (quiet && c.category !== 'EMERGENCY') continue
    if (c.template.status !== 'APPROVED') { await pause(c.id, `Template status is ${c.template.status}`); continue }
    if (limit === undefined) { await pause(c.id, 'Meta did not report a sending limit. Check the account before resuming.'); continue }
    const batch = await db.waRecipient.findMany({ where: { campaignId: c.id, status: 'QUEUED', nextAttemptAt: { lte: new Date() } }, take: cfg.batchSize, include: { contact: true } })
    /* Meta counts unique people over a rolling day, so load who was reached once per batch and add to it while sending. */
    const day = new Date(Date.now() - 86400_000), reached = new Set((await db.waRecipient.findMany({ where: { submittedAt: { gt: day } }, distinct: ['contactId'], select: { contactId: true } })).map((x) => x.contactId))
    for (const r of batch) {
      if ((await db.waCampaign.findUnique({ where: { id: c.id }, select: { status: true } }))?.status !== 'RUNNING') break
      if (limit !== null && reached.size >= limit && !reached.has(r.contactId)) return sent
      /* Consent is checked again at the last moment: someone may have opted out since approval. */
      const consent = (await currentConsent(r.contactId)).get(c.category), stop = await db.waSuppression.findUnique({ where: { phone: r.contact.phone } }), week = await db.waRecipient.count({ where: { contactId: r.contactId, submittedAt: { gt: addDays(new Date(), -7) } } })
      if (stop || !consent?.granted || (c.category !== 'EMERGENCY' && week >= cfg.maxPerContact7Days)) { await db.waRecipient.updateMany({ where: { id: r.id, status: 'QUEUED' }, data: { status: 'SKIPPED', error: stop || !consent?.granted ? 'Opted out' : 'Weekly limit reached' } }); continue }
      if (!(await db.waRecipient.updateMany({ where: { id: r.id, status: 'QUEUED' }, data: { status: 'SENDING', attempts: { increment: 1 }, nextAttemptAt: new Date() } })).count) continue
      try { const id = await whatsapp.sendTemplate(r.contact.phone, c.template.name, c.template.language, json<string[]>(c.variables, []).map((v) => v.replace(/\{name\}/g, r.contact.name?.split(' ')[0] || 'there'))); await db.waRecipient.update({ where: { id: r.id }, data: { status: 'SUBMITTED', messageId: id, submittedAt: new Date() } }); reached.add(r.contactId); sent++ }
      catch (e: any) {
        const w = e instanceof WaError ? e : new WaError('UNKNOWN', e.message, 'permanent'), d = { errorCode: w.code, error: w.message }
        if (w.kind === 'restricted') { await db.waRecipient.update({ where: { id: r.id }, data: { status: 'QUEUED', ...d } }); await pause(c.id, `Meta reported: ${w.message} (${w.code})`); break }
        /* A dropped connection may still have delivered the message. */
        if (w.code === 'NETWORK') await db.waRecipient.update({ where: { id: r.id }, data: { status: 'UNKNOWN', ...d } })
        else if (w.kind === 'transient' && r.attempts + 1 < 4) await db.waRecipient.update({ where: { id: r.id }, data: { status: 'QUEUED', nextAttemptAt: new Date(Date.now() + 60_000 * 4 ** r.attempts), ...d } })
        else await db.waRecipient.update({ where: { id: r.id }, data: { status: 'FAILED', ...d } })
        const x = await report(c.id), tried = x.submitted + x.failed; if (tried >= cfg.pauseMinSample && (x.failed / tried) * 100 >= cfg.pauseFailurePercent) { await pause(c.id, `${Math.round((x.failed / tried) * 100)}% of messages failed`); break }
      }
      if (env.NODE_ENV !== 'test') await new Promise((s) => setTimeout(s, 1000 / cfg.sendsPerSecond))
    }
    if (!(await db.waRecipient.count({ where: { campaignId: c.id, status: { in: ['QUEUED', 'SENDING'] } } }))) await db.waCampaign.updateMany({ where: { id: c.id, status: 'RUNNING' }, data: { status: 'COMPLETED', finishedAt: new Date() } })
  }
  return sent
}

// ───────────── Meta webhook ─────────────
const appSecret = () => env.WHATSAPP_APP_SECRET || (env.WHATSAPP_PROVIDER === 'mock' ? 'mock-app-secret' : '')
api.get('/webhooks/whatsapp', (req, res) => { if (env.WHATSAPP_VERIFY_TOKEN && req.query['hub.mode'] === 'subscribe' && safeEqual(String(req.query['hub.verify_token']), env.WHATSAPP_VERIFY_TOKEN)) res.type('text/plain').send(String(req.query['hub.challenge'])); else res.sendStatus(403) })
const STOP = /^\s*(stop|unsubscribe|opt\s*-?out|stop promotions|ఆపు|ఆపండి)\s*[.!]*\s*$/i
api.post('/webhooks/whatsapp', async (req, res) => {
  const raw = req.rawBody ?? Buffer.alloc(0), sig = req.get('x-hub-signature-256') ?? ''
  if (!appSecret() || !safeEqual('sha256=' + hmac(raw, appSecret()), sig)) throw new ApiError(401, 'BAD_SIGNATURE', 'Signature check failed.')
  for (const e of JSON.parse(raw.toString()).entry ?? []) for (const ch of e.changes ?? []) {
    const v = ch.value ?? {}
    for (const m of v.messages ?? []) { const text = m.text?.body ?? m.button?.text ?? m.button?.payload ?? m.interactive?.button_reply?.title ?? ''; const p = parseMobile('+' + m.from); if (p && STOP.test(text)) await suppress(p, 'STOP', 'whatsapp') }
    for (const s of v.statuses ?? []) {
      const r = await db.waRecipient.findUnique({ where: { messageId: s.id } }); if (!r) continue; const at = new Date(Number(s.timestamp) * 1000)
      /* Updates can arrive out of order; a message never moves backwards. */
      if (s.status === 'delivered') await db.waRecipient.updateMany({ where: { id: r.id, status: { in: ['SUBMITTED', 'FAILED'] } }, data: { status: 'DELIVERED', deliveredAt: at } })
      if (s.status === 'read') await db.waRecipient.updateMany({ where: { id: r.id, status: { not: 'READ' } }, data: { status: 'READ', readAt: at, deliveredAt: r.deliveredAt ?? at } })
      if (s.status === 'failed') await db.waRecipient.updateMany({ where: { id: r.id, status: 'SUBMITTED' }, data: { status: 'FAILED', errorCode: String(s.errors?.[0]?.code ?? ''), error: s.errors?.[0]?.title } })
    }
    if (ch.field === 'message_template_status_update') { const st = String(v.event), t = await db.waTemplate.findFirst({ where: { name: v.message_template_name, language: v.message_template_language } }); if (t) { await db.waTemplate.update({ where: { id: t.id }, data: { status: st } }); if (st !== 'APPROVED') for (const c of await db.waCampaign.findMany({ where: { templateId: t.id } })) await pause(c.id, `Meta changed the template to ${st}`) } }
    if (ch.field === 'message_template_quality_update') { const q = String(v.new_quality_score), t = await db.waTemplate.findFirst({ where: { name: v.message_template_name, language: v.message_template_language } }); if (t) { await db.waTemplate.update({ where: { id: t.id }, data: { quality: q } }); if (q === 'RED') for (const c of await db.waCampaign.findMany({ where: { templateId: t.id } })) await pause(c.id, 'Meta rates this template as low quality: people are blocking or reporting it') } }
    if (ch.field === 'phone_number_quality_update') { const ev = String(v.event); if (/FLAGGED|DOWNGRADE/i.test(ev)) { for (const c of await db.waCampaign.findMany({ where: { status: { in: ['RUNNING', 'SCHEDULED'] } } })) await pause(c.id, `Meta lowered the quality or limit of our number (${ev})`); await notifyStaff('whatsapp.approve', { title: 'Meta warning about our WhatsApp number', body: `${ev}. Current limit: ${v.current_limit ?? 'not reported'}.`, dedupeKey: `waquality:${ev}:${Math.floor(Date.now() / 3600_000)}` }) } }
    if (ch.field === 'account_update' && /RESTRICT|BAN|DISABLED|VIOLATION/i.test(String(v.event))) for (const c of await db.waCampaign.findMany({ where: { status: { in: ['RUNNING', 'SCHEDULED'] } } })) await pause(c.id, `Meta account notice: ${v.event}`)
  }
  res.json({ ok: true })
})
