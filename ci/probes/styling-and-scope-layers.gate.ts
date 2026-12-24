import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { glob } from 'glob'
import postcss, { type ChildNode } from 'postcss'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'
import { editions, emit } from './styling-and-scope-output'

export function layerFindings(path: string, css: string): Violation[] {
  const tree = postcss.parse(css, { from: path })
  function outsideLayer(node: ChildNode): boolean {
    if (node.type === 'comment') return false
    if (node.type !== 'atrule') return true
    if (node.name === 'charset') return false
    if (node.name === 'import') {
      const [, layer] = postcss.list.space(node.params)
      return !/^layer\(\s*thestralui\s*\)$/.test(layer ?? '')
    }
    if (['media', 'supports', 'container', 'scope', 'starting-style'].includes(node.name))
      return !!node.nodes?.some(outsideLayer)
    return node.name !== 'layer' || node.params.trim() !== 'thestralui'
  }
  const outside = tree.nodes.filter(outsideLayer)
  if (!outside.length) return []
  const digest = createHash('sha256').update(outside.map(String).join('\n')).digest('hex')
  return [
    {
      path,
      rule: 'css-outside-thestralui-layer',
      line: outside[0].source?.start?.line,
      snippet: digest,
      message: `${outside.length} top-level CSS blocks outside @layer thestralui`,
    },
  ]
}

async function publishedSheets() {
  const paths = await glob('code/{core,ui,compiler,packages}/**/*.css', {
    ignore: ['**/node_modules/**', '**/.thestralui/**', '**/coverage/**'],
  })
  const published: string[] = []
  for (const path of paths.sort()) {
    let dir = dirname(path)
    while (dir !== '.') {
      const manifest = Bun.file(join(dir, 'package.json'))
      if (await manifest.exists()) {
        const pkg = await manifest.json()
        const file = relative(dir, path)
        if (
          !pkg.private &&
          (!pkg.files ||
            pkg.files.some(
              (entry: string) =>
                file === entry ||
                file.startsWith(entry + '/') ||
                new Bun.Glob(entry).match(file)
            ))
        )
          published.push(path)
        break
      }
      dir = dirname(dir)
    }
  }
  if (!published.includes('code/core/web/reset.css'))
    throw Error('Missing published web reset')
  return published
}

export default {
  name: 'styling-and-scope-layers',
  description: 'Contain emitted and published CSS in the public thestralui layer.',
  async run() {
    const violations: Violation[] = []
    for (const edition of editions) {
      const path = `code/core/config/src/${edition}.ts`
      for (const layer of ['thestralui', '']) {
        const css = emit('layer', edition, layer)
        if (!css.includes('--background:'))
          throw Error(`Missing emitted theme rules for ${edition}`)
        violations.push(
          ...layerFindings(path, css).map((v) => ({
            ...v,
            rule: layer ? 'configured-' + v.rule : 'default-' + v.rule,
          }))
        )
      }
    }
    const sheets = await publishedSheets()
    for (const path of sheets)
      violations.push(...layerFindings(path, await readFile(path, 'utf8')))
    return {
      violations,
      notes: [
        `Checked six emitted config sheets and ${sheets.length} published stylesheets.`,
      ],
    }
  },
} satisfies Gate
