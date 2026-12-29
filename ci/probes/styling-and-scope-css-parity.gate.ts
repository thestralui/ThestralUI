import type { Page } from '@playwright/test'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { launchChromium } from './styling-and-scope-chromium'
import { emit, editions } from './styling-and-scope-output'

type Vars = Record<string, string>
type Sheet = {
  css: string
  tokens: Vars
  themes: Record<string, Vars>
  classes: Record<string, { explicit: string; system: string }>
  nativeFace: string
}

export async function parityFindings(page: Page, path: string, sheet: Sheet) {
  if (!Object.keys(sheet.tokens).length || !sheet.themes.light || !sheet.themes.dark)
    throw Error('Missing runtime tokens or modes')
  await page.setContent('<!doctype html><html><head></head><body></body></html>')
  await page.addStyleTag({ content: sheet.css })
  const violations: Violation[] = []
  if (sheet.css.includes(sheet.nativeFace) || /--f-face(?:-|:)/.test(sheet.css)) {
    violations.push({
      path,
      rule: 'native-face-in-web-css',
      snippet: 'native font face emitted in web CSS',
    })
  }
  for (const system of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: system })
    for (const requested of ['light', 'dark', 'system'] as const) {
      const explicit = requested !== 'system'
      const scheme = explicit ? requested : system
      const failures = await page.evaluate(
        ({ system, scheme, explicit, tokens, themes, classes }) => {
          const root = document.documentElement
          root.className = explicit ? 't_' + scheme : ''
          document.body.replaceChildren()
          const elements = new Map<string, HTMLElement>([[scheme, root]])
          for (const name of Object.keys(themes).sort()) {
            if (!name.startsWith(scheme + '_')) continue
            const el = document.createElement('span')
            el.className = classes[name][explicit ? 'explicit' : 'system']
            const parent = elements.get(name.slice(0, name.lastIndexOf('_')))
            ;(parent && parent !== root ? parent : document.body).append(el)
            elements.set(name, el)
          }
          const failures: string[] = []
          function check(
            context: string,
            style: CSSStyleDeclaration,
            values: Record<string, string>
          ) {
            const differences: string[] = []
            for (const [key, expected] of Object.entries(values)) {
              const actual = style.getPropertyValue(key).trim()
              if (actual !== expected)
                differences.push(
                  `${key} expected ${expected}, CSS ${actual || '(missing)'}`
                )
            }
            if (differences.length)
              failures.push(context + ' ' + differences.sort().join('\n'))
          }
          const mode = explicit
            ? `explicit ${scheme} on ${system} OS`
            : `system ${system}`
          check(mode + ' tokens', getComputedStyle(root), tokens)
          for (const [name, el] of elements)
            check(
              (explicit ? `explicit ${system} OS ` : 'system ') + name,
              getComputedStyle(el),
              themes[name]
            )
          return failures
        },
        {
          system,
          scheme,
          explicit,
          tokens: sheet.tokens,
          themes: sheet.themes,
          classes: sheet.classes,
        }
      )
      for (const snippet of failures)
        violations.push({
          path,
          rule: 'css-runtime-value',
          snippet,
          message:
            snippet.split('\n')[0] +
            ` (${snippet.split('\n').length} mismatched variables)`,
        })
    }
  }
  return violations
}

export default {
  name: 'styling-and-scope-css-parity',
  description:
    'Compare Chromium’s computed theme and token variables with the public runtime.',
  async run() {
    const browser = await launchChromium()
    try {
      const page = await browser.newPage()
      const violations: Violation[] = []
      let themes = 0
      let tokens = 0
      for (const edition of editions) {
        const sheet: Sheet = JSON.parse(emit('parity', edition))
        themes += Object.keys(sheet.themes).length
        tokens += Object.keys(sheet.tokens).length
        violations.push(
          ...(await parityFindings(
            page,
            `packages/content/presets/src/${edition}.ts`,
            sheet
          ))
        )
      }
      return {
        violations,
        notes: [
          `${themes} themes under explicit and system schemes, ${tokens} token values and three native font face probes.`,
        ],
      }
    } finally {
      await browser.close()
    }
  },
} satisfies Gate
