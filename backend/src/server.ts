import { app } from './app.ts'
import { env } from './config.ts'
import { db } from './lib/db.ts'
const s = app.listen(env.PORT, () => console.log(`API on ${env.API_URL} (docs at /docs)`))
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => s.close(async () => { await db.$disconnect(); process.exit(0) }))
