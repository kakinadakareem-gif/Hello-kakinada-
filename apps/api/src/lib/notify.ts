import nodemailer from 'nodemailer'
import { env } from '../config.ts'
import { db, type Tx } from './db.ts'
import { enqueue } from './queue.ts'
export const NOTIFICATION_TYPES = { LISTING: 'Listing approvals and changes', LEAD: 'New enquiries', PAYMENT: 'Payments and receipts', SUBSCRIPTION: 'Plan expiry reminders', JOB_ALERT: 'Job alerts', LOCAL: 'Local updates' } as const
export type NotificationType = keyof typeof NOTIFICATION_TYPES
/* One notification per event. dedupeKey makes a repeat of the same event a no-op, whichever client or webhook caused it. */
export async function notify(n: { userId: string; type: NotificationType; title: string; body: string; link?: string; dedupeKey?: string }, tx?: Tx) {
  const c = tx ?? db
  if (n.dedupeKey && (await c.notification.findUnique({ where: { dedupeKey: n.dedupeKey } }))) return
  const row = await c.notification.create({ data: n })
  await enqueue('notification.deliver', { id: row.id }, { tx, uniqueKey: `notify:${row.id}` })
}
const mailer = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null
export async function deliver({ id }: { id: string }) {
  const n = await db.notification.findUnique({ where: { id }, include: { user: { include: { pushTokens: true, notificationPrefs: true } } } })
  if (!n) return
  const pref = n.user.notificationPrefs.find((p) => p.type === n.type), errors: string[] = []
  const once = async (channel: string, target: string, send: (() => Promise<void>) | null) => {
    const key = { notificationId_channel_target: { notificationId: id, channel, target } }
    const d = await db.notificationDelivery.upsert({ where: key, create: { notificationId: id, channel, target }, update: {} })
    if (['SENT', 'SKIPPED'].includes(d.status)) return
    if (!send) { await db.notificationDelivery.update({ where: key, data: { status: 'SKIPPED', error: 'Channel is not configured' } }); return }
    try { await send(); await db.notificationDelivery.update({ where: key, data: { status: 'SENT', error: null } }) }
    catch (e: any) { errors.push(e.message); await db.notificationDelivery.update({ where: key, data: { status: 'FAILED', error: String(e.message).slice(0, 1000) } }) }
  }
  if (pref?.push !== false) for (const t of n.user.pushTokens) await once('push', t.token, async () => {
    const r = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: t.token, title: n.title, body: n.body, data: { link: n.link } }), signal: AbortSignal.timeout(10_000) })
    const j: any = await r.json()
    if (j.data?.details?.error === 'DeviceNotRegistered') { await db.pushToken.deleteMany({ where: { token: t.token } }); return }
    if (!r.ok || j.data?.status === 'error') throw new Error(j.data?.message ?? `Expo push HTTP ${r.status}`)
  })
  if (n.user.email && pref?.email !== false) await once('email', n.user.email, mailer && (async () => { await mailer.sendMail({ from: env.MAIL_FROM, to: n.user.email!, subject: n.title, text: `${n.body}\n\n${n.link ? env.WEB_URL + n.link : env.WEB_URL}` }) }))
  if (errors.length) throw new Error(errors.join('; '))
}
