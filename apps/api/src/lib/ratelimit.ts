import { db } from './db.ts'
import { ApiError } from './errors.ts'
/* Fixed-window counter kept in the database, so limits hold across several API processes. */
export async function hit(key: string, max: number, windowSec: number, message = 'Too many attempts. Please wait and try again.') {
  const start = new Date(Math.floor(Date.now() / (windowSec * 1000)) * windowSec * 1000), k = key.slice(0, 180)
  await db.$executeRaw`INSERT INTO RateLimit (\`key\`, windowStart, \`count\`) VALUES (${k}, ${start}, 1) ON DUPLICATE KEY UPDATE \`count\` = IF(windowStart = VALUES(windowStart), \`count\` + 1, 1), windowStart = VALUES(windowStart)`
  const row = await db.rateLimit.findUnique({ where: { key: k } })
  if (row && row.count > max) throw new ApiError(429, 'RATE_LIMITED', message, { retryAfterSec: Math.max(1, Math.ceil((start.getTime() + windowSec * 1000 - Date.now()) / 1000)) })
}
