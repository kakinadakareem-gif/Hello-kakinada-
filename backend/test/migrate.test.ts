import { close } from './helpers.ts'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import mariadb from 'mariadb'
import { losesData, migrate } from '../scripts/apply-migrations.ts'
after(close)
test('start-up migrations: fill an empty database once, and refuse one that belongs to something else', async () => {
  const before = process.env.DATABASE_URL!, u = new URL(before), name = `hk_start_${Date.now()}_test`
  const c = await mariadb.createConnection({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), allowPublicKeyRetrieval: true })
  try {
    await c.query(`CREATE DATABASE ${name}`); u.pathname = `/${name}`; process.env.DATABASE_URL = String(u)
    await Promise.all([migrate(), migrate()])
    const [{ n }] = await c.query(`SELECT COUNT(*) n FROM ${name}._prisma_migrations`), [{ d }] = await c.query(`SELECT COUNT(DISTINCT migration_name) d FROM ${name}._prisma_migrations`)
    assert.ok(Number(n) >= 4); assert.equal(Number(n), Number(d))
    await c.query(`DROP DATABASE ${name}`); await c.query(`CREATE DATABASE ${name}`); await c.query(`CREATE TABLE ${name}.wp_posts (id INT)`)
    await assert.rejects(migrate(), /something else/)
    assert.equal((await c.query(`SHOW TABLES FROM ${name}`)).length, 1)
  } finally { process.env.DATABASE_URL = before; await c.query(`DROP DATABASE IF EXISTS ${name}`); await c.end() }
})
test('a migration that loses data is recognised', () => {
  assert.ok(losesData('ALTER TABLE `a` DROP COLUMN `b`;')); assert.ok(losesData('DROP TABLE `a`')); assert.ok(losesData('DELETE FROM a'))
  assert.ok(!losesData('CREATE TABLE a (b INT, FOREIGN KEY (b) REFERENCES c(id) ON DELETE CASCADE ON UPDATE CASCADE); -- DROP TABLE x')); assert.ok(!losesData('ALTER TABLE a DROP INDEX b, ADD INDEX c(d)'))
})
