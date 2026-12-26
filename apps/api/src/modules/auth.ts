import { OAuth2Client } from 'google-auth-library'
import { z } from 'zod'
import { env } from '../config.ts'
import { audit } from '../lib/audit.ts'
import { clearSession, startSession } from '../lib/auth.ts'
import { hashPassword, sha256, token, verifyPassword } from '../lib/crypto.ts'
import { db, json } from '../lib/db.ts'
import { ApiError, bad, conflict, notFound } from '../lib/errors.ts'
import { route } from '../lib/http.ts'
import { NOTIFICATION_TYPES } from '../lib/notify.ts'
import { hit } from '../lib/ratelimit.ts'
import { mobile as mob, parseMobile, uniqueSlug, maskPhone } from '../lib/util.ts'
import { requestOtp, useTicket, verifyOtp } from './otp.ts'
import { linkContact } from './whatsapp.ts'

export const Password = z.string().min(8, 'Use at least 8 characters.').max(200)
const Name = z.string().trim().min(2, 'Enter your name.').max(100)
const Email = z.email('Enter a valid email address.').transform((e) => e.toLowerCase())
const makeTicket = async (kind: string, data: object) => { const t = token(); await db.authTicket.create({ data: { tokenHash: sha256(t), kind, data: data as any, expiresAt: new Date(Date.now() + 20 * 60_000) } }); return t }
async function takeTicket<T>(t: string, kind: string): Promise<T> {
  const row = await db.authTicket.findUnique({ where: { tokenHash: sha256(t) } })
  if (!row || row.kind !== kind || !(await db.authTicket.updateMany({ where: { id: row.id, consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() } })).count) throw bad('TICKET_EXPIRED', 'This step has expired. Please start again.')
  return json<T>(row.data, {} as T)
}
export async function me(id: string) {
  const u = await db.user.findUniqueOrThrow({ where: { id }, include: { primaryProfileType: true, extraProfiles: { include: { profileType: true } }, location: true, _count: { select: { notifications: { where: { readAt: null } } } } } })
  return { id: u.id, name: u.name, mobile: u.mobile, mobileVerified: !!u.mobileVerifiedAt, email: u.email, slug: u.slug, bio: u.bio, primaryProfileType: u.primaryProfileType, extraProfileTypes: u.extraProfiles.map((e) => e.profileType), location: u.location, hasPassword: !!u.passwordHash, googleLinked: !!u.googleSub, unread: u._count.notifications, createdAt: u.createdAt }
}
const tag = 'auth'

route('post', '/auth/otp/request', { tag, summary: 'Send a mobile OTP', access: 'public', body: z.object({ mobile: z.string(), purpose: z.enum(['REGISTER', 'LOGIN', 'RESET_PASSWORD', 'LINK_MOBILE']) }), async handler({ req, body }) {
  const mobile = mob(body.mobile)
  /* For sign-in and reset, an unknown number gets the same answer but no SMS, so the reply never reveals who has an account. */
  const send = body.purpose === 'REGISTER' || body.purpose === 'LINK_MOBILE' || !!(await db.user.findFirst({ where: { mobile, status: 'ACTIVE' } }))
  return requestOtp(req, mobile, body.purpose, send)
} })
route('post', '/auth/otp/verify', { tag, summary: 'Check an OTP and receive a one-time ticket', access: 'public', body: z.object({ challengeId: z.string(), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.') }), async handler({ req, body }) {
  await hit(`otpv:ip:${req.ip}`, 60, 3600)
  const c = await db.otpChallenge.findUnique({ where: { id: body.challengeId } })
  if (c?.purpose === 'ADMIN_LOGIN') throw bad('OTP_EXPIRED', 'Use the admin panel for this code.')
  const r = await verifyOtp(body.challengeId, body.code)
  return { ticket: r.ticket, accountExists: !!(await db.user.findUnique({ where: { mobile: r.mobile } })) }
} })
route('post', '/auth/register', { tag, summary: 'Create an account (needs a verified mobile ticket)', access: 'public', status: 201,
  body: z.object({ ticket: z.string(), name: Name, password: Password.optional(), email: Email.optional(), profileTypeId: z.string().min(1, 'Choose a profile type.'), locationId: z.string().optional(), googleTicket: z.string().optional() }),
  async handler({ req, res, body }) {
    if (!body.password && !body.googleTicket) throw new ApiError(422, 'VALIDATION', 'Please check the highlighted fields.', { fields: { password: 'Choose a password.' } })
    const pt = await db.profileType.findFirst({ where: { id: body.profileTypeId, active: true } }); if (!pt) throw bad('PROFILE_TYPE', 'Choose a profile type from the list.')
    if (body.locationId && !(await db.location.findUnique({ where: { id: body.locationId } }))) throw bad('LOCATION', 'Choose a location from the list.')
    const mobile = await useTicket(body.ticket, 'REGISTER', false)
    if (await db.user.findUnique({ where: { mobile } })) throw conflict('ACCOUNT_EXISTS', 'This mobile number already has an account. Please sign in.')
    if (body.email && !body.googleTicket && (await db.user.findUnique({ where: { email: body.email } }))) throw conflict('EMAIL_TAKEN', 'This email address is already used by another account.')
    await useTicket(body.ticket, 'REGISTER')
    const g = body.googleTicket ? await takeTicket<{ sub: string; email: string }>(body.googleTicket, 'google') : null
    const user = await db.user.create({ data: { name: body.name, mobile, mobileVerifiedAt: new Date(), email: g?.email ?? body.email, emailVerifiedAt: g ? new Date() : null, googleSub: g?.sub, passwordHash: body.password ? await hashPassword(body.password) : null, primaryProfileTypeId: pt.id, locationId: body.locationId, slug: await uniqueSlug(body.name, (slug) => db.user.findUnique({ where: { slug } })) } })
    await linkContact(user.id)
    return { user: await me(user.id), ...(await startSession(req, res, user.id, 'USER')) }
  } })
route('post', '/auth/login', { tag, summary: 'Sign in with mobile or email and password', access: 'public', body: z.object({ identifier: z.string().min(3, 'Enter your mobile number or email.'), password: z.string().min(1, 'Enter your password.').max(200) }), async handler({ req, res, body }) {
  const id = body.identifier.trim().toLowerCase(), m = parseMobile(id)
  await hit(`login:ip:${req.ip}`, 50, 900); await hit(`login:id:${m ?? id}`, 10, 900)
  const u = await db.user.findFirst({ where: m ? { mobile: m } : { email: id } })
  const v = await verifyPassword(body.password, u?.passwordHash ?? null)
  if (!u || !v.ok) throw new ApiError(401, 'BAD_LOGIN', 'The mobile number, email or password is not correct.')
  if (u.status !== 'ACTIVE') throw new ApiError(403, 'SUSPENDED', 'This account is suspended. Please contact support.')
  if (v.upgrade) await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(body.password) } })
  if (!u.mobileVerifiedAt) return { mobileVerificationRequired: true, linkTicket: await makeTicket('link', { userId: u.id }) }
  return { user: await me(u.id), ...(await startSession(req, res, u.id, 'USER')) }
} })
route('post', '/auth/login/otp', { tag, summary: 'Sign in with a verified mobile ticket', access: 'public', body: z.object({ ticket: z.string() }), async handler({ req, res, body }) {
  const u = await db.user.findFirst({ where: { mobile: await useTicket(body.ticket, 'LOGIN'), status: 'ACTIVE' } }); if (!u) throw notFound('Account')
  return { user: await me(u.id), ...(await startSession(req, res, u.id, 'USER')) }
} })
route('post', '/auth/link-mobile', { tag, summary: 'Finish sign-in for an older account by verifying a mobile', access: 'public', body: z.object({ linkTicket: z.string(), ticket: z.string() }), async handler({ req, res, body }) {
  const mobile = await useTicket(body.ticket, 'LINK_MOBILE', false)
  if (await db.user.findUnique({ where: { mobile } })) throw conflict('MOBILE_TAKEN', 'This mobile number belongs to another account. Sign in to that account, or contact support to join them.')
  const { userId } = await takeTicket<{ userId: string }>(body.linkTicket, 'link'); await useTicket(body.ticket, 'LINK_MOBILE')
  await db.user.update({ where: { id: userId }, data: { mobile, mobileVerifiedAt: new Date() } }); await linkContact(userId)
  return { user: await me(userId), ...(await startSession(req, res, userId, 'USER')) }
} })
route('post', '/auth/password/reset', { tag, summary: 'Set a new password with a verified mobile ticket', access: 'public', body: z.object({ ticket: z.string(), password: Password }), async handler({ body }) {
  const u = await db.user.findFirst({ where: { mobile: await useTicket(body.ticket, 'RESET_PASSWORD'), status: 'ACTIVE' } }); if (!u) throw notFound('Account')
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(body.password) } }); await db.session.deleteMany({ where: { userId: u.id } })
  await audit(null, 'password.reset', 'User', u.id)
} })
const google = new OAuth2Client()
export const googleVerifier = { verify: async (idToken: string) => { const t = await google.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_IDS.split(',').map((x) => x.trim()) }); const p = t.getPayload()!; return { sub: p.sub, email: p.email!, emailVerified: !!p.email_verified, name: p.name ?? '' } } }
route('post', '/auth/google', { tag, summary: 'Sign in with a Google ID token; new users must still verify a mobile', access: 'public', body: z.object({ idToken: z.string() }), async handler({ req, res, body }) {
  if (!env.GOOGLE_CLIENT_IDS && env.NODE_ENV !== 'test') throw new ApiError(503, 'GOOGLE_OFF', 'Google sign-in is not set up yet.')
  let g; try { g = await googleVerifier.verify(body.idToken) } catch { throw new ApiError(401, 'GOOGLE_INVALID', 'Google sign-in failed. Please try again.') }
  if (!g.emailVerified) throw new ApiError(401, 'GOOGLE_INVALID', 'This Google account has no verified email.')
  const email = g.email.toLowerCase()
  let u = await db.user.findUnique({ where: { googleSub: g.sub } })
  if (!u) {
    const same = await db.user.findUnique({ where: { email } })
    /* Joining by email is safe only when that email was proven before. Otherwise whoever typed it first could capture the account. */
    if (same && !same.emailVerifiedAt) throw conflict('LINK_REQUIRED', 'An account already uses this email. Sign in with your password or mobile OTP instead.')
    if (!same) return { registrationRequired: true, googleTicket: await makeTicket('google', { sub: g.sub, email }), name: g.name, email }
    u = await db.user.update({ where: { id: same.id }, data: { googleSub: g.sub } })
  }
  if (u.status !== 'ACTIVE') throw new ApiError(403, 'SUSPENDED', 'This account is suspended. Please contact support.')
  if (!u.mobileVerifiedAt) return { mobileVerificationRequired: true, linkTicket: await makeTicket('link', { userId: u.id }) }
  return { user: await me(u.id), ...(await startSession(req, res, u.id, 'USER')) }
} })
route('post', '/auth/logout', { tag, summary: 'Sign out', access: 'user', async handler({ req, res }) { await db.session.deleteMany({ where: { id: req.auth!.sessionId } }); clearSession(res, 'USER') } })

route('get', '/me', { summary: 'My profile', access: 'user', handler: ({ user }) => me(user.id) })
route('patch', '/me', { summary: 'Update my profile and additional roles', access: 'user', body: z.object({ name: Name.optional(), email: Email.nullable().optional(), bio: z.string().max(1000).nullable().optional(), locationId: z.string().nullable().optional(), primaryProfileTypeId: z.string().optional(), extraProfileTypeIds: z.array(z.string()).max(12).optional() }), async handler({ body, user }) {
  const { extraProfileTypeIds: ex, ...d } = body
  if (d.email && d.email !== user.email && (await db.user.findUnique({ where: { email: d.email } }))) throw conflict('EMAIL_TAKEN', 'This email address is already used by another account.')
  const ids = [...new Set([...(ex ?? []), ...(d.primaryProfileTypeId ? [d.primaryProfileTypeId] : [])])]
  if (ids.length !== (await db.profileType.count({ where: { id: { in: ids }, active: true } }))) throw bad('PROFILE_TYPE', 'Choose profile types from the list.')
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { ...d, ...(d.email !== undefined && d.email !== user.email && { emailVerifiedAt: null }) } })
    if (ex) { await tx.userProfileType.deleteMany({ where: { userId: user.id } }); const primary = d.primaryProfileTypeId ?? user.primaryProfileTypeId; await tx.userProfileType.createMany({ data: [...new Set(ex)].filter((x) => x !== primary).map((profileTypeId) => ({ userId: user.id, profileTypeId })) }) }
  })
  await linkContact(user.id); return me(user.id)
} })
route('post', '/me/password', { summary: 'Change my password and sign out other devices', access: 'user', body: z.object({ current: z.string().optional(), password: Password }), async handler({ req, body, user }) {
  await hit(`pw:${user.id}`, 10, 900)
  if (user.passwordHash && !(await verifyPassword(body.current ?? '', user.passwordHash)).ok) throw bad('BAD_PASSWORD', 'Your current password is not correct.')
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.password) } }); await db.session.deleteMany({ where: { userId: user.id, id: { not: req.auth!.sessionId } } })
} })
route('post', '/me/mobile', { summary: 'Move my account to a new verified mobile number', access: 'user', body: z.object({ ticket: z.string(), password: z.string().optional() }), async handler({ req, body, user }) {
  await hit(`pw:${user.id}`, 10, 900)
  if (user.passwordHash && !(await verifyPassword(body.password ?? '', user.passwordHash)).ok) throw bad('BAD_PASSWORD', 'Your password is not correct.')
  const mobile = await useTicket(body.ticket, 'LINK_MOBILE', false)
  if (await db.user.findUnique({ where: { mobile } })) throw conflict('MOBILE_TAKEN', 'This mobile number belongs to another account.')
  await useTicket(body.ticket, 'LINK_MOBILE')
  await db.user.update({ where: { id: user.id }, data: { mobile, mobileVerifiedAt: new Date() } }); await db.session.deleteMany({ where: { userId: user.id, id: { not: req.auth!.sessionId } } })
  await linkContact(user.id); await audit(req, 'mobile.change', 'User', user.id); return me(user.id)
} })
route('get', '/me/sessions', { summary: 'Where I am signed in', access: 'user', async handler({ req, user }) { return (await db.session.findMany({ where: { userId: user.id, kind: 'USER', expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: 'desc' } })).map((s) => ({ id: s.id, userAgent: s.userAgent, lastSeenAt: s.lastSeenAt, current: s.id === req.auth!.sessionId })) } })
route('delete', '/me/sessions/:id', { summary: 'Sign out one device', access: 'user', async handler({ params, user }) { await db.session.deleteMany({ where: { id: params.id, userId: user.id } }) } })
route('delete', '/me', { summary: 'Delete my account and personal details', access: 'user', body: z.object({ confirm: z.literal('DELETE') }), async handler({ req, res, user }) {
  if (user.adminRoleId) throw bad('STAFF_ACCOUNT', 'Ask an administrator to remove your staff role first.')
  await db.$transaction(async (tx) => {
    await tx.listing.updateMany({ where: { ownerId: user.id }, data: { status: 'ARCHIVED', phone: null, whatsapp: null, email: null, contactName: null, address: null } })
    /* Payment and consent records stay for legal reasons, detached from the person's profile. */
    await tx.waContact.updateMany({ where: { userId: user.id }, data: { userId: null, name: null } })
    if (user.mobile) await tx.waSuppression.createMany({ data: [{ phone: user.mobile, reason: 'ACCOUNT_DELETED', source: 'account' }], skipDuplicates: true })
    await tx.lead.updateMany({ where: { userId: user.id }, data: { name: null, phone: null, message: null, userId: null, anonymisedAt: new Date() } })
    await tx.pushToken.deleteMany({ where: { userId: user.id } }); await tx.favourite.deleteMany({ where: { userId: user.id } }); await tx.notification.deleteMany({ where: { userId: user.id } }); await tx.session.deleteMany({ where: { userId: user.id } })
    await tx.user.update({ where: { id: user.id }, data: { status: 'DELETED', name: 'Deleted user', mobile: null, mobileVerifiedAt: null, email: null, passwordHash: null, googleSub: null, bio: null, locationId: null } })
  })
  await audit(req, 'account.delete', 'User', user.id); clearSession(res, 'USER')
} })
route('get', '/me/notifications', { summary: 'My notifications', access: 'user', handler: ({ user }) => db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100 }) })
route('post', '/me/notifications/read', { summary: 'Mark notifications as read', access: 'user', body: z.object({ ids: z.array(z.string()).optional() }), async handler({ body, user }) { await db.notification.updateMany({ where: { userId: user.id, readAt: null, ...(body.ids && { id: { in: body.ids } }) }, data: { readAt: new Date() } }) } })
route('get', '/me/notification-preferences', { summary: 'My notification settings', access: 'user', async handler({ user }) { const p = await db.notificationPreference.findMany({ where: { userId: user.id } }); return Object.entries(NOTIFICATION_TYPES).map(([type, label]) => ({ type, label, push: p.find((x) => x.type === type)?.push ?? true, email: p.find((x) => x.type === type)?.email ?? true })) } })
route('put', '/me/notification-preferences', { summary: 'Change one notification setting', access: 'user', body: z.object({ type: z.enum(Object.keys(NOTIFICATION_TYPES) as any), push: z.boolean(), email: z.boolean() }), async handler({ body, user }) { const b = body as any; await db.notificationPreference.upsert({ where: { userId_type: { userId: user.id, type: b.type } }, create: { userId: user.id, ...b }, update: { push: b.push, email: b.email } }) } })
route('post', '/me/push-tokens', { summary: 'Register this phone for push', access: 'user', body: z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[/).max(180), platform: z.enum(['android', 'ios']) }), async handler({ body, user }) { await db.pushToken.upsert({ where: { token: body.token }, create: { ...body, userId: user.id }, update: { userId: user.id, platform: body.platform } }) } })

/* Staff: password first, then an OTP on the registered mobile. */
route('post', '/admin/auth/login', { tag: 'admin auth', summary: 'Admin sign-in, step 1', access: 'public', body: z.object({ identifier: z.string(), password: z.string().max(200) }), async handler({ req, body }) {
  const id = body.identifier.trim().toLowerCase(), m = parseMobile(id)
  await hit(`alogin:ip:${req.ip}`, 20, 900); await hit(`alogin:id:${m ?? id}`, 8, 900)
  const u = await db.user.findFirst({ where: { ...(m ? { mobile: m } : { email: id }), status: 'ACTIVE' } }), v = await verifyPassword(body.password, u?.passwordHash ?? null)
  if (!u?.adminRoleId || !u.mobile || !v.ok) throw new ApiError(401, 'BAD_LOGIN', 'These sign-in details are not correct.')
  return { ...(await requestOtp(req, u.mobile, 'ADMIN_LOGIN')), sentTo: maskPhone(u.mobile) }
} })
route('post', '/admin/auth/verify', { tag: 'admin auth', summary: 'Admin sign-in, step 2', access: 'public', body: z.object({ challengeId: z.string(), code: z.string().regex(/^\d{6}$/) }), async handler({ req, res, body }) {
  await hit(`otpv:ip:${req.ip}`, 60, 3600)
  const r = await verifyOtp(body.challengeId, body.code); if (r.purpose !== 'ADMIN_LOGIN') throw bad('OTP_EXPIRED', 'Please start again.')
  const u = await db.user.findFirst({ where: { mobile: await useTicket(r.ticket, 'ADMIN_LOGIN'), status: 'ACTIVE', adminRoleId: { not: null } } }); if (!u) throw notFound('Account')
  await startSession(req, res, u.id, 'ADMIN'); await db.auditLog.create({ data: { actorId: u.id, action: 'admin.login', entity: 'User', entityId: u.id, ip: req.ip } })
} })
route('get', '/admin/auth/me', { tag: 'admin auth', summary: 'Current staff member', access: 'admin', handler: ({ req, user }) => ({ id: user.id, name: user.name, permissions: [...req.auth!.permissions] }) })
route('post', '/admin/auth/logout', { tag: 'admin auth', summary: 'Admin sign-out', access: 'admin', async handler({ req, res }) { await db.session.deleteMany({ where: { id: req.auth!.sessionId } }); clearSession(res, 'ADMIN') } })
