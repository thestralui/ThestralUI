import { ThemeProvider } from 'thestralui/theme-persistence'
import { runInNewContext } from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

function initialClasses(stored: string | null, dark: boolean, forcedTheme?: string) {
  const markup = renderToStaticMarkup(
    createElement(ThemeProvider, { forcedTheme })
  )
  const script = /^<script>([\s\S]+)<\/script>$/.exec(markup)
  if (!script?.[1]) throw Error('Expected a single inline theme script')
  const classes = new Set(['app', 't_light', 't_dark'])
  runInNewContext(script[1], {
    document: {
      documentElement: {
        classList: {
          remove: (name: string) => classes.delete(name),
          add: (name: string) => classes.add(name),
        },
      },
    },
    window: { matchMedia: (media: string) => ({ matches: dark, media }) },
    localStorage: { getItem: (key: string) => (key === 'theme' ? stored : null) },
  })
  return [...classes]
}

test('the server theme script applies stored or system preference before hydration', () => {
  expect(initialClasses(null, false)).toEqual(['app', 't_light'])
  expect(initialClasses('system', true)).toEqual(['app', 't_dark'])
  expect(initialClasses('light', true)).toEqual(['app', 't_light'])
  expect(initialClasses('light', false, 'dark')).toEqual(['app', 't_dark'])
})

test('the Pages Router receives the same pre-paint script as the App Router', () => {
  let source = ''
  const markup = renderToStaticMarkup(
    createElement(ThemeProvider, {
      renderScript(script) {
        source = script
        return createElement('script', { id: 'next-themes-script' }, script)
      },
    })
  )
  expect(markup).toContain('id="next-themes-script"')
  expect(source).toContain('localStorage')
  expect(renderToStaticMarkup(createElement(ThemeProvider))).toBe(`<script>${source}</script>`)
})
