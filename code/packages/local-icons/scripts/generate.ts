import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Figma } from '../../../../packages/content/icons/src/figma'
import * as lucide from '../../../../packages/content/icons/src/lucide'

// Use the CLI's local SVG reader so regeneration needs no network and produces
// the same independent, tree-shakable components as the app-facing command.
const dir = mkdtempSync(join(tmpdir(), 'thestralui-icons-'))
try {
  const names = Object.entries({ ...lucide, Figma }).map(([name, shapes]) => {
    const children = shapes.map(([tag, attributes]) => {
      const props = Object.entries(attributes)
        .map(([key, value]) => `${key}="${value}"`)
        .join(' ')
      return `<${tag} ${props} />`
    })
    const svg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
${children.join('\n')}
</svg>`
    const file = name.toLowerCase()
    writeFileSync(join(dir, `${file}.svg`), svg)
    return `${name}=${file}`
  })

  execFileSync(
    'node',
    [
      require.resolve('@thestralui/cli'),
      'icons',
      'add',
      '--from',
      dir,
      '--out',
      'src/icons',
      ...names,
    ],
    { stdio: 'inherit' }
  )
  // The CLI generates standalone app files. The packaged icons share the
  // same vector binding as the other native drawing consumers.
  for (const file of readdirSync('src/icons')) {
    if (!file.endsWith('.tsx')) continue
    const path = join('src/icons', file)
    const source = readFileSync(path, 'utf8')
    writeFileSync(path, source.replace("from 'react-native-svg'", "from '../vector'"))
  }
  writeFileSync('icons.json', JSON.stringify(Object.keys(lucide).sort(), null, 2) + '\n')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
