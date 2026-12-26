import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
test('the start file has no top-level await, because Hostinger loads it with require()', () => {
  assert.ok(!/^(await|\s{2}await)\b|^(try|const .*= await)\b/m.test(readFileSync('server.js', 'utf8').replace(/async function start[\s\S]*?\n}\n/, '')))
})
