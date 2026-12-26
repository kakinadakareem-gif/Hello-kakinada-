/* Applies prisma/migrations in order and records them in Prisma's own table,
   for machines where Prisma's native engine cannot be downloaded. */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import mariadb from 'mariadb'
if (existsSync('.env')) process.loadEnvFile('.env')
const u = new URL(process.env.DATABASE_URL!)
const db = await mariadb.createConnection({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1), multipleStatements: true })
await db.query('CREATE TABLE IF NOT EXISTS `_prisma_migrations` (`id` VARCHAR(36) PRIMARY KEY NOT NULL, `checksum` VARCHAR(64) NOT NULL, `finished_at` DATETIME(3), `migration_name` VARCHAR(255) NOT NULL, `logs` TEXT, `rolled_back_at` DATETIME(3), `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `applied_steps_count` INTEGER UNSIGNED NOT NULL DEFAULT 0) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
const done = new Set((await db.query('SELECT migration_name n FROM _prisma_migrations WHERE finished_at IS NOT NULL')).map((r: any) => r.n))
for (const d of readdirSync('prisma/migrations', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  if (done.has(d)) continue
  const sql = readFileSync(`prisma/migrations/${d}/migration.sql`, 'utf8')
  await db.query(sql)
  await db.query('INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, applied_steps_count) VALUES (?,?,NOW(3),?,1)', [randomUUID(), createHash('sha256').update(sql).digest('hex'), d])
  console.log('applied', d)
}
await db.end()
