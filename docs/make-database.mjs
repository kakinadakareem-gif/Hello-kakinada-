/* Writes docs/DATABASE.md (tables, links, diagram) from schema.prisma: node docs/make-database.mjs */
import { readFileSync, writeFileSync } from 'node:fs'
const s = readFileSync('apps/api/prisma/schema.prisma', 'utf8'), names = [...s.matchAll(/^model (\w+)/gm)].map((m) => m[1]), rel = []; let sec = '', out = '', seen = {}
for (const line of s.split('\n')) { const h = line.match(/^\/\/ ─+ (.+?) ─+/); if (h) sec = h[1]; const m = line.match(/^model (\w+)/); if (m) (seen[sec] ??= []).push(m[1]) }
for (const [, n, b] of s.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) for (const f of b.matchAll(/^\s+(\w+)\s+(\w+)(\?|\[\])?.*@relation\(.*fields: \[(\w+)\].*onDelete: (\w+)/gm)) rel.push([n, f[2], f[4], !!f[3], f[5]])
out += `# Database\n\nMade by \`node docs/make-database.mjs\` from \`apps/api/prisma/schema.prisma\`. ${names.length} tables, ${rel.length} links.\n\nMoney is stored in paise. Dates are stored in UTC. Payment, consent, campaign and audit rows are never deleted with their owner (Restrict).\n`
for (const [k, v] of Object.entries(seen)) { const r = rel.filter(([a]) => v.includes(a)); out += `\n## ${k}\n\n${v.map((x) => `\`${x}\``).join(', ')}\n\n\`\`\`mermaid\nerDiagram\n${r.map(([a, b, f, o]) => `  ${b} ${o ? '|o' : '||'}--o{ ${a} : ${f}`).join('\n') || v.map((x) => `  ${x}`).join('\n')}\n\`\`\`\n` }
writeFileSync('docs/DATABASE.md', out); console.log(names.length, 'tables')
