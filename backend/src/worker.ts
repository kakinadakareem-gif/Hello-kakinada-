import './config.ts'
import { beat, handlers, housekeeping, lockConnection, safe, withLock } from './jobs.ts'
import { runNext } from './lib/queue.ts'
import { sendTick, syncTemplates } from './modules/whatsapp.ts'
import { whatsapp } from './providers/whatsapp.ts'
const lock = await lockConnection()
let stop = false; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { stop = true })
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms))
const loop = async (n: string, every: number, f: () => Promise<unknown>) => { while (!stop) { await safe(n, f); for (let i = 0; i < every / 500 && !stop; i++) await nap(500) } }
console.log('Worker started')
await Promise.all([
  (async () => { while (!stop) if (!(await safe('jobs', () => runNext(handlers)))) await nap(1000) })(),
  loop('housekeeping', 60_000, async () => { await beat('worker'); await housekeeping() }),
  loop('whatsapp', 5_000, () => withLock(lock, 'whatsapp', () => sendTick())),
  whatsapp ? loop('templates', 900_000, syncTemplates) : null,
])
process.exit(0)
