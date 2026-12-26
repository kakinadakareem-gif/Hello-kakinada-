/* Writes the first migration from schema.prisma without Prisma's native engine.
   Names follow Prisma's own conventions, so `prisma migrate` can take over afterwards. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import internals from '@prisma/internals'
const dmmf: any = await internals.getDMMF({ datamodel: readFileSync('prisma/schema.prisma', 'utf8') })
const { models, enums, indexes } = dmmf.datamodel
const enumMap = new Map(enums.map((e: any) => [e.name, e.values.map((v: any) => `'${v.name}'`).join(', ')]))
const base: any = { String: 'VARCHAR(191)', Int: 'INTEGER', BigInt: 'BIGINT', Boolean: 'BOOLEAN', DateTime: 'DATETIME(3)', Json: 'JSON', Float: 'DOUBLE' }
const nm = (t: string, cols: string[], suf: string) => { const n = `${t}_${cols.join('_')}`; return n.slice(0, 64 - suf.length - 1) + '_' + suf }
const q = (c: string[]) => c.map((x) => `\`${x}\``).join(', ')
const out: string[] = [], fks: string[] = []
for (const m of models) {
  const lines: string[] = [], keys: string[] = []
  for (const f of m.fields) {
    if (f.kind === 'object') {
      if (f.relationFromFields?.length) {
        const del = { Cascade: 'CASCADE', SetNull: 'SET NULL', Restrict: 'RESTRICT', NoAction: 'NO ACTION' }[f.relationOnDelete as string] ?? (f.isRequired ? 'RESTRICT' : 'SET NULL')
        const upd = f.relationOnUpdate === 'Restrict' ? 'RESTRICT' : 'CASCADE'
        fks.push(`ALTER TABLE \`${m.name}\` ADD CONSTRAINT \`${nm(m.name, f.relationFromFields, 'fkey')}\` FOREIGN KEY (${q(f.relationFromFields)}) REFERENCES \`${f.type}\`(${q(f.relationToFields)}) ON DELETE ${del} ON UPDATE ${upd};`)
      }
      continue
    }
    const native = f.nativeType ? f.nativeType[0].toUpperCase() + (f.nativeType[1].length ? `(${f.nativeType[1].join(',')})` : '') : null
    const type = f.kind === 'enum' ? `ENUM(${enumMap.get(f.type)})` : native ?? base[f.type]
    let def = ''
    if (f.hasDefaultValue) {
      if (typeof f.default === 'object') def = f.default.name === 'now' ? ' DEFAULT CURRENT_TIMESTAMP(3)' : f.default.name === 'autoincrement' ? ' AUTO_INCREMENT' : ''
      else def = ` DEFAULT ${typeof f.default === 'string' ? `'${f.default}'` : f.default}`
    }
    lines.push(`    \`${f.name}\` ${type} ${f.isRequired ? 'NOT NULL' : 'NULL'}${def}`)
    if (f.isUnique) keys.push(`    UNIQUE INDEX \`${nm(m.name, [f.name], 'key')}\`(\`${f.name}\`)`)
  }
  for (const u of m.uniqueFields) keys.push(`    UNIQUE INDEX \`${nm(m.name, u, 'key')}\`(${q(u)})`)
  for (const i of indexes.filter((i: any) => i.model === m.name && i.type === 'normal')) { const c = i.fields.map((x: any) => x.name); keys.push(`    INDEX \`${nm(m.name, c, 'idx')}\`(${q(c)})`) }
  const pk = m.primaryKey?.fields ?? [m.fields.find((f: any) => f.isId).name]
  out.push(`-- CreateTable\nCREATE TABLE \`${m.name}\` (\n${[...lines, '', ...keys, `    PRIMARY KEY (${q(pk)})`].join(',\n').replace(',\n,\n', ',\n\n')}\n) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`)
}
/* Without a target this only writes the full current schema to /tmp, to compare a hand-written migration against. The first migration itself is never rewritten. */
const target = process.argv[2] ?? '/tmp/hk-full-schema'; if (target.includes('_init')) throw new Error('The first migration has already been applied'); mkdirSync(target, { recursive: true })
writeFileSync(target + '/migration.sql', out.join('\n\n') + '\n\n-- AddForeignKey\n' + fks.join('\n') + '\n')
console.log(models.length, 'tables,', fks.length, 'foreign keys')
