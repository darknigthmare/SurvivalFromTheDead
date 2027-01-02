import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const pattern = /(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.mjs)['"]/g

test('Dépôt · le jeu n’importe aucun prototype et les maquettes se résolvent encore', () => {
  for (const file of readdirSync(root + '/src').filter((f) => f.endsWith('.mjs')))
    assert.ok(!readFileSync(root + '/src/' + file, 'utf8').includes('prototypes/'), file)
  for (const file of readdirSync(root + '/src/prototypes').filter((f) => f.endsWith('.mjs'))) {
    const path = root + '/src/prototypes/' + file
    for (const [, target] of readFileSync(path, 'utf8').matchAll(pattern))
      assert.ok(existsSync(resolve(dirname(path), target)), file + ' → ' + target)
  }
  for (const page of ['prototype', 'fps', 'unified', 'world3d'])
    for (const [, target] of readFileSync(root + '/' + page + '.html', 'utf8').matchAll(/["'](\.?\/?src\/[^"']+)["']/g))
      assert.ok(existsSync(resolve(root, target.replace(/^\//, ''))), page + ' → ' + target)
})
