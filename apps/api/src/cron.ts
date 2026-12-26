/* For hosting without a permanent worker: run this every minute from cron. It works for at most 50 seconds and never overlaps with itself. */
import { burst } from './jobs.ts'
import { db } from './lib/db.ts'
console.log(JSON.stringify(await burst())); await db.$disconnect(); process.exit(0)
