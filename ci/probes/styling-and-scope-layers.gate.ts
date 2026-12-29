import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { glob } from 'glob'
import postcss, { type ChildNode } from 'postcss'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Page } from '@playwright/test'
import { getBaseCSS } from '../../code/core/web/src/dom/baseCSS'
import type { Gate } from './run'
import { launchChromium } from './styling-and-scope-chromium'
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

// Full-sheet layering is opt-in. In the default cascade an earlier unlayered
// host reset must not expand a padded View. Limit that mode to the public
// design system and require its rules to match the configured sheet.
export async function defaultLayerFindings(
  page: Page,
  path: string,
  css: string,
  configured: string
): Promise<Violation[]> {
  const findings: Violation[] = []
  const tree = postcss.parse(css, { from: path })
  const layered = postcss.parse(configured, { from: path })
  const outer = layered.first
  const base = postcss.parse(getBaseCSS()).nodes
  const compact = (node: ChildNode) =>
    String(node).replace(/\s/g, '').replaceAll(';}', '}')
  const designRule = (node: ChildNode, scheme = false): boolean => {
    if (node.type === 'atrule') {
      if (node.name === 'layer') return node.params === 'thestralui'
      return (
        node.name === 'media' &&
        /^\(prefers-color-scheme:(dark|light)\)$/.test(node.params) &&
        !!node.nodes?.every((child) => designRule(child, true))
      )
    }
    if (node.type !== 'rule') return false
    if (
      (scheme && node.selector === 'body') ||
      node.selectors.every((s) => /^\.t_[\w-]+ ::selection$/.test(s))
    )
      return node.nodes.every(
        (d) => d.type === 'decl' && ['color', 'background'].includes(d.prop)
      )
    if (node.selector === ':where(.font_body, .font_heading, .is_View)')
      return node.nodes.every((d) => d.type === 'decl' && d.prop === 'font-family')
    return (
      node.selectors.every((s) => /^(?::root|\.t_|\.tm_)/.test(s)) &&
      node.nodes.every((d) =>
        d.type === 'decl'
          ? d.prop.startsWith('--')
          : d.type === 'atrule' && d.name === 'layer' && d.params === 'thestralui'
      )
    )
  }
  if (
    !base.every((node, index) => compact(node) === compact(tree.nodes[index])) ||
    !tree.nodes.slice(base.length).every((node) => designRule(node))
  ) {
    findings.push({
      path,
      rule: 'default-css-outside-thestralui-layer',
      snippet: 'unexpected rule outside the default reset, fonts and theme styles',
    })
  }
  // Unlayered themes put priority on their contrast tokens inside a nested
  // layer. In a configured layer the contrast media query wins on its own.
  tree.walkAtRules('layer', (layer) => {
    const media = layer.first
    if (
      layer.params !== 'thestralui' ||
      layer.nodes?.length !== 1 ||
      media?.type !== 'atrule' ||
      media.name !== 'media' ||
      media.params !== '(prefers-contrast:more)'
    )
      return
    media.walkDecls((d) => {
      if (!d.prop.startsWith('--') || !d.important)
        findings.push({ path, rule: 'default-contrast-priority', snippet: String(d) })
      d.important = false
    })
    layer.replaceWith(media)
  })
  if (
    layered.nodes.length !== 1 ||
    outer?.type !== 'atrule' ||
    outer.name !== 'layer' ||
    outer.params !== 'thestralui' ||
    outer.nodes?.map(String).join('\n') !== tree.nodes.map(String).join('\n')
  ) {
    findings.push({
      path,
      rule: 'default-layer-parity',
      snippet: 'default and configured design-system rules differ',
    })
  }
  await page.setContent('<!doctype html><style>* { box-sizing: content-box }</style>')
  await page.addStyleTag({ content: css })
  const widths = await page.evaluate(() => {
    return ['is_View', 'host'].map((className) => {
      const el = document.createElement('div')
      el.className = className
      el.style.cssText = 'width:100px;padding:10px;border:1px solid'
      document.body.append(el)
      return el.getBoundingClientRect().width
    })
  })
  if (widths[0] !== 100 || widths[1] !== 122)
    findings.push({
      path,
      rule: 'default-host-box-sizing',
      snippet: `View and host widths ${widths.join(', ')} (expected 100, 122)`,
    })
  return findings
}

async function publishedSheets() {
  const paths = await glob(
    '{code/{core,ui,packages},devtools,tests/compiler,packages/content}/**/*.css',
    {
      ignore: ['**/node_modules/**', '**/.thestralui/**', '**/coverage/**'],
    }
  )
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
  description:
    'Verify opt-in layering, default reset isolation and published stylesheet containment.',
  async run() {
    const violations: Violation[] = []
    const browser = await launchChromium()
    try {
      const page = await browser.newPage()
      for (const edition of editions) {
        const path = `code/core/config/src/${edition}.ts`
        const configured = emit('layer', edition, 'thestralui')
        const css = emit('layer', edition)
        if (!configured.includes('--background:') || !css.includes('--background:'))
          throw Error(`Missing emitted theme rules for ${edition}`)
        violations.push(
          ...layerFindings(path, configured).map((v) => ({
            ...v,
            rule: 'configured-' + v.rule,
          })),
          ...(await defaultLayerFindings(page, path, css, configured))
        )
      }
    } finally {
      await browser.close()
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
