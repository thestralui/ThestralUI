// The config package explicitly lists the legacy entry files it still ships.
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const dir = resolve(import.meta.dirname, '../../code/core/config')
const { files, exports: entrypoints } = JSON.parse(
  await readFile(join(dir, 'package.json'), 'utf8')
)
const outputs = new Map()
for (const file of files) {
  const key = file.replace(/\.(?:cjs|d\.ts|native\.js)$/, '')
  const entry = entrypoints['./' + key]
  if (!entry || typeof entry !== 'object') continue
  if (file.endsWith('.d.ts'))
    outputs.set(file, `export * from '${entry.types.replace(/\.d\.ts$/, '')}'\n`)
  else if (file.endsWith('.cjs'))
    outputs.set(file, `Object.assign(module.exports, require('${entry.require}'))\n`)
  else if (file.endsWith('.native.js'))
    outputs.set(
      file,
      `Object.assign(module.exports, require('${entry.require.replace(/\.cjs$/, '.native.js')}'))\n`
    )
  else {
    for (const suffix of ['cjs', 'js', 'native.cjs', 'native.js']) {
      const target = suffix.startsWith('native')
        ? entry.require.replace(/\.cjs$/, '.native.js')
        : entry.require
      const consumer = suffix.endsWith('cjs')
        ? 'thestralui static compiler'
        : 'metro without package exports'
      outputs.set(
        join(file, 'index.' + suffix),
        `// compat with ${consumer}\nObject.assign(module.exports, require('.${target}'))\n`
      )
    }
  }
}
if (!outputs.has('v6.cjs')) throw Error('Missing config fallback targets')
for (const [file, content] of outputs) {
  const path = join(dir, file)
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== content)
      throw Error(`Stale config fallback: ${file}`)
  } else {
    await writeFile(path, content)
  }
}
console.log(`Checked ${outputs.size} config subpath fallbacks`)
