/* The file a hosting panel starts (Hostinger: entry file apps/api/server.js). It runs the TypeScript code directly, applies new database migrations first, and then opens the port the host gives it. */
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { register } from 'tsx/esm/api'
process.chdir(dirname(fileURLToPath(import.meta.url)))
process.env.NODE_ENV ??= 'production'
register()
try {
  if (process.env.MIGRATE_ON_START !== '0') await (await import('./scripts/apply-migrations.ts')).migrate()
  if (process.env.SEED_ON_START === '1') { await (await import('./prisma/seed.ts')).seed(); console.log('Starting data is in place. Remove SEED_ON_START, ADMIN_MOBILE and ADMIN_PASSWORD now.') }
  await import('./src/server.ts')
} catch (e) { console.error('The API could not start:', e); process.exit(1) }
