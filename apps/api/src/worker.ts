import './config.ts'
import mariadb from 'mariadb'
import { env } from './config.ts'
import { deliver } from './lib/notify.ts'
import { runNext } from './lib/queue.ts'
import { maintenance } from './modules/maintenance.ts'
import { sendTick, syncTemplates } from './modules/whatsapp.ts'
import { whatsapp } from './providers/whatsapp.ts'
/* A named database lock keeps campaign sending to one worker, even if two are started by mistake. */
const u = new URL(env.DATABASE_URL), lock = await mariadb.createConnection({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), allowPublicKeyRetrieval: ['127.0.0.1', 'localhost'].includes(u.hostname) })
let stop = false; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { stop = true })
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms)), safe = async (n: string, f: () => Promise<unknown>) => { try { return await f() } catch (e: any) { console.error(`[worker] ${n}: ${e.stack ?? e}`); return false } }
const loop = async (n: string, every: number, f: () => Promise<unknown>) => { while (!stop) { await safe(n, f); for (let i = 0; i < every / 500 && !stop; i++) await nap(500) } }
console.log('Worker started')
await Promise.all([
  (async () => { while (!stop) if (!(await safe('jobs', () => runNext({ 'notification.deliver': deliver })))) await nap(1000) })(),
  loop('maintenance', 60_000, maintenance),
  loop('whatsapp', 5_000, async () => { const [{ got }] = await lock.query("SELECT GET_LOCK('hk_whatsapp', 0) got"); if (Number(got) === 1) try { await sendTick() } finally { await lock.query("SELECT RELEASE_LOCK('hk_whatsapp')") } }),
  whatsapp ? loop('templates', 900_000, syncTemplates) : null,
])
process.exit(0)
