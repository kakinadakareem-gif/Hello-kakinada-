import type { Request } from 'express'
import { db, type Tx } from './db.ts'
export const audit = (req: Request | null, action: string, entity: string, entityId: string | null, data?: object, tx: Tx | typeof db = db) =>
  tx.auditLog.create({ data: { actorId: req?.auth?.user.id ?? null, action, entity, entityId, data: data as any, ip: req?.ip?.slice(0, 64) } })
