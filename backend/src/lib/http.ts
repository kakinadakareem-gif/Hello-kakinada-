import { Router, type Request, type Response } from 'express'
import { z, type ZodType } from 'zod'
import type { Permission } from './permissions.ts'
import { ApiError, forbidden } from './errors.ts'
import type { AuthContext } from './auth.ts'

declare global { namespace Express { interface Request { auth?: AuthContext; rawBody?: Buffer; requestId?: string } } }
type Access = 'public' | 'user' | 'admin' | Permission
type Def<B extends ZodType, Q extends ZodType> = {
  summary: string; access: Access; body?: B; query?: Q; status?: number; before?: any[]; tag?: string; multipart?: boolean
  handler: (ctx: { req: Request; res: Response; body: z.infer<B>; query: z.infer<Q>; params: Record<string, string>; user: AuthContext['user'] }) => Promise<unknown> | unknown
}
export const docs: any[] = []
export const api = Router()
/* One definition per endpoint: it validates, authorises, handles and documents itself, so none of the four can drift apart. */
export function route<B extends ZodType = ZodType<any>, Q extends ZodType = ZodType<any>>(method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, def: Def<B, Q>) {
  docs.push({ method, path, ...def })
  api[method](path, ...(def.before ?? []), async (req: Request, res: Response) => {
    if (def.access !== 'public') {
      if (!req.auth) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in.')
      const wantsAdmin = def.access !== 'user'
      if (wantsAdmin && req.auth.kind !== 'ADMIN') throw forbidden('Please sign in to the admin panel.')
      if (wantsAdmin && def.access !== 'admin' && !req.auth.permissions.has(def.access as Permission)) throw forbidden()
    }
    const body = def.body ? parse(def.body, req.body) : (undefined as any)
    const query = def.query ? parse(def.query, req.query) : (req.query as any)
    const out = await def.handler({ req, res, body, query, params: req.params as any, user: req.auth?.user as any })
    if (res.headersSent) return
    if (out === undefined) res.status(204).end(); else res.status(def.status ?? 200).json(out)
  })
}
function parse<T extends ZodType>(schema: T, value: unknown): z.infer<T> {
  const r = schema.safeParse(value ?? {})
  if (!r.success) throw new ApiError(422, 'VALIDATION', 'Please check the highlighted fields.', { fields: Object.fromEntries(r.error.issues.map((i) => [i.path.join('.') || '_', i.message])) })
  return r.data
}
export const Page = z.object({ page: z.coerce.number().int().min(1).max(5000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) })
export const paged = <T>(items: T[], total: number, q: { page: number; limit: number }) => ({ items, page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) })
export const skip = (q: { page: number; limit: number }) => ({ skip: (q.page - 1) * q.limit, take: q.limit })

export function openapi() {
  const paths: any = {}
  const js = (s: ZodType) => { const { $schema, ...r } = z.toJSONSchema(s, { io: 'input', unrepresentable: 'any' }) as any; return r }
  for (const d of docs) {
    const p = d.path.replace(/:(\w+)/g, '{$1}')
    const q = d.query ? js(d.query) : null
    ;(paths[p] ??= {})[d.method] = {
      tags: [d.tag ?? p.split('/')[1]], summary: d.summary, security: d.access === 'public' ? [] : [{ bearer: [] }, { cookie: [] }],
      description: d.access === 'public' ? 'No sign-in needed.' : d.access === 'user' ? 'Needs a signed-in user.' : `Needs an admin session${d.access === 'admin' ? '' : ` with permission \`${d.access}\``}.`,
      parameters: [...[...d.path.matchAll(/:(\w+)/g)].map((m: any) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })), ...Object.entries(q?.properties ?? {}).map(([name, schema]) => ({ name, in: 'query', required: q.required?.includes(name) && !(schema as any).default, schema }))],
      ...(d.body && { requestBody: { required: true, content: { 'application/json': { schema: js(d.body) } } } }),
      ...(d.multipart && { requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } }, required: ['file'] } } } } }),
      responses: { [d.status ?? 200]: { description: 'Success' }, 422: { $ref: '#/components/responses/Error' }, 429: { $ref: '#/components/responses/Error' } },
    }
  }
  return { openapi: '3.1.0', info: { title: 'Hello Kakinada API', version: '1.0.0', description: 'One API for the website, admin panel, Android and iOS. Money is in paise. List endpoints take `page` and `limit` (max 100) and return `items`, `total` and `pages`. A 429 response carries `error.details.retryAfterSec`.' }, servers: [{ url: '/v1' }], paths,
    components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' }, cookie: { type: 'apiKey', in: 'cookie', name: 'hk_session' } }, responses: { Error: { description: 'Error', content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} } } } }, example: { error: { code: 'VALIDATION', message: 'Please check the highlighted fields.', details: { fields: { title: 'Required' } } } } } } } } } }
}
