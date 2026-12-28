// Keep published entry paths and source maps local to the existing packages
// until the public routes switch. Only data crosses this boundary. Algorithms,
// drivers and application defaults continue to compile in their own workspace.
import { mkdirSync, readFileSync, readdirSync, watch, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../../..')
const packs = join(root, 'packages/content')
const inputs = {
  config: join(packs, 'presets/src'),
  shorthands: join(packs, 'presets/src/shorthands'),
  themes: join(packs, 'themes/src'),
  'config-v5': join(packs, 'themes/src/v5'),
  'config-default': join(root, 'tests/support/config-default/src'),
}

const watching = process.argv.includes('--watch')
const target = process.argv.slice(2).find((arg) => arg !== '--watch')
const check = target === '--check'
if (target && !check && !Object.hasOwn(inputs, target)) {
  throw Error('Unknown content target ' + target)
}

for (const [name, source] of Object.entries(inputs)) {
  if (target && !check && name !== target) continue
  if (watching) watch(source, { recursive: true }, () => stage(name, source))
  stage(name, source)
}

function stage(name: string, source: string) {
  const pkg = join(root, 'code/core', name)
  const dir = join(pkg, 'src')
  // Use the build's declared file list to catch removed inputs and refuse
  // accidental collisions with a handwritten builder or entry.
  const { outputs } = JSON.parse(readFileSync(join(pkg, 'turbo.json'), 'utf8')).tasks
    .build
  const pending = new Set<string>(
    outputs.filter((file: string) => file.startsWith('src/'))
  )
  function emit(file: string, output = file) {
    if (!pending.delete('src/' + output))
      throw Error('Undeclared content output ' + join(dir, output))
    const input = join(source, file)
    const dest = join(dir, output)
    let text = readFileSync(input, 'utf8')
    if (name === 'config') {
      // Resolve stock selections through the public routes in the packed config.
      text = text
        .replaceAll('../../themes/src', '@thestralui/themes')
        .replaceAll('./shorthands/v5', '@thestralui/shorthands/v4')
        .replaceAll('./shorthands/v6', '@thestralui/shorthands/v6')
        .replaceAll("'./v6-base'", "'./v6-base-preset'")
    }
    if (name === 'config-v5') {
      // The builder still lives in config-v5. Resolve only its relative edges
      // against the new location. All other imports stay package-local.
      text = text.replace(/from '(\.\.\/[^']+)'/g, (original, specifier: string) => {
        const target = resolve(dirname(input), specifier)
        if (!target.startsWith(dir + '/')) return original
        const path = relative(dirname(dest), target)
        return "from '" + (path.startsWith('.') ? path : './' + path) + "'"
      })
    }
    if (name === 'shorthands' && file !== 'index.ts') {
      // Contextual typing checks every target and keeps the public properties
      // writable while preserving each value's literal type.
      text =
        "import type { TextStyle } from '@thestralui/web'\n\n" +
        text
          .trimEnd()
          .replace(/ as const$/, ' satisfies Record<string, keyof TextStyle>') +
        '\n\nexport type Shorthands = typeof shorthands\nexport type ShorthandKeys = keyof Shorthands\n'
    }
    const data = Buffer.from(text)
    let prev: Buffer | undefined
    try {
      prev = readFileSync(dest)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    if (prev?.equals(data)) return
    if (check) throw Error('Stale package input ' + dest + '. Rebuild ' + name)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, data)
  }

  for (const file of readdirSync(source, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(file) || (name !== 'config-v5' && file.includes('/'))) continue
    if (name === 'config' && file === 'v5-base.ts') emit(file, 'v5-preset.ts')
    else if (name === 'config' && file === 'v6-base.ts') emit(file, 'v6-base-preset.ts')
    else if (name === 'config' && file === 'v6.ts') emit(file, 'v6-preset.ts')
    else emit(file, name === 'config-v5' && !file.includes('/') ? 'v5/' + file : file)
  }
  // Each version must still export its own mutable map.
  if (name === 'shorthands') emit('v5.ts', 'v4.ts')
  if (pending.size)
    throw Error('Missing content inputs for ' + name + ': ' + [...pending].join(', '))
}
