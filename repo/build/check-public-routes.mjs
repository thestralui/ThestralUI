// The package exports map replaces the old config fallback files. Every
// resolution target, including the compiler's CommonJS path, must be present.
import { readFile, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const dir = resolve(import.meta.dirname, '../../packages/thestralui')
const { exports: routes } = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
if (!routes['./presets/v6']?.['thestralui-compiler']?.require)
  throw Error('Missing v6 config fallback target')

async function check(route, entry) {
  if (typeof entry === 'string') {
    if (!entry.startsWith('./') || !(await stat(join(dir, entry))).isFile())
      throw Error('Missing public entry ' + route + ' → ' + entry)
    return
  }
  if (!entry || !Object.keys(entry).length) throw Error('Empty export ' + route)
  for (const [condition, value] of Object.entries(entry))
    await check(route + ' / ' + condition, value)
}

for (const [route, entry] of Object.entries(routes)) await check(route, entry)
console.log('Checked ' + Object.keys(routes).length + ' public routes')
