import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { act, cleanup, render } from '@testing-library/react'
import { useContext, useLayoutEffect, Suspense, startTransition } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { afterEach, expect, test } from 'vitest'
import {
  createThestralUI,
  Theme,
  ThestralUIProvider,
  FontLanguage,
  installThestralUIConfig,
} from '../web/src'
import { getThemeProxied } from '../web/src/hooks/getThemeProxied'
import { forceUpdateThemes, ThemeStateContext } from '../web/src/hooks/useThemeState'
import { scanAllSheets, updateRules } from '../web/src/helpers/insertStyleRule'
const base = getDefaultThestralUIConfig()
const key = 'theme key with spaces and a very long name that must be hashed'
const config = createThestralUI({
  ...base,
  settings: { ...base.settings, addThemeClassName: 'html' },
  themes: { light: { color: 'red', [key]: 7 }, dark: { color: 'blue', [key]: 9 } },
})
afterEach(cleanup)
test('rebuilds authored first palette, hashed key names and numeric values from generated CSS', () => {
  const sheet = document.createElement('style')
  const css = config.getCSS()
  sheet.textContent = css
    .split('\n')
    .filter((line) => line.includes('.tm_xxt') || line.startsWith(':root{--t'))
    .join('\n')
  document.head.append(sheet)
  try {
    const themes = scanAllSheets(true)!
    expect(themes[0].names).toEqual(['light'])
    expect(themes[0].theme[key].val).toBe(7)
    expect(themes.find((entry) => entry.names.includes('dark'))?.theme[key].val).toBe(9)
  } finally {
    sheet.remove()
  }
})
test('an explicitly first dark palette overrides the implicit light default', () => {
  const sheet = document.createElement('style')
  const darkFirst = createThestralUI({
    ...base,
    themes: { dark: { color: 'blue' }, light: { color: 'red' } },
  })
  sheet.textContent = darkFirst
    .getCSS()
    .split('\n')
    .filter((line) => line.includes('.tm_xxt'))
    .join('\n')
  document.head.append(sheet)
  try {
    expect(scanAllSheets(true)?.[0].names).toEqual(['dark'])
  } finally {
    sheet.remove()
    installThestralUIConfig(config)
  }
})
test('scans past unrelated rules, merges sheets and split overrides, and preserves Unicode and reordered selectors', () => {
  const mount = (text: string) => {
    const el = document.createElement('style')
    el.textContent = text
    document.head.append(el)
    return el
  }
  const a = mount(
    '.other{color:red}'.repeat(8002) +
      'body.t_夜, .tm_xxt {--bg:red;--fg:black} :root .t_day,.tm_xxt{--fg:navy}'
  )
  const b = mount('.tm_xxt, :root .t_夜 {--fg:white} .tm_xxt,body.t_夜{--extra:blue}')
  try {
    const found = scanAllSheets(true)!
    const night = found.find((entry) => entry.names.includes('夜'))!.theme
    expect([night.bg.val, night.fg.val, night.extra.val]).toEqual([
      'red',
      'white',
      'blue',
    ])
    expect(found.some((entry) => entry.names.includes('day'))).toBe(true)
  } finally {
    a.remove()
    b.remove()
  }
})
test('incremental CSS includes a later rule sorting before an emitted identifier', () => {
  updateRules('zz-end', ['.zz-end{color:red}'])
  config.getNewCSS()
  config.getNewCSS()
  updateRules('aa-start', ['.aa-start{color:blue}'])
  expect(config.getNewCSS()).toContain('.aa-start')
  expect(config.getNewCSS()).not.toContain('.aa-start')
})
test('deferred theme variable reads subscribe only their originating reader', () => {
  const state = { theme: config.themes.light, name: 'light' } as any
  const a = { current: null as Set<string> | null },
    b = { current: null as Set<string> | null }
  const variable = getThemeProxied({}, state, a).color
  getThemeProxied({}, state, b)
  expect(variable!.val).toBe('red')
  expect(a.current?.has('color')).toBe(true)
  expect(b.current).toBeNull()
})
test('suspended palette changes never publish into a committed scope', async () => {
  let committed: any
  const pending = new Promise(() => {})
  function Reader({ suspend }: { suspend: boolean }) {
    const scope = useContext(ThemeStateContext)
    useLayoutEffect(() => {
      committed = scope
    })
    if (suspend) throw pending
    return <b>Ready</b>
  }
  const tree = (next: boolean, suspend = next) => (
    <ThestralUIProvider disableInjectCSS config={config}>
      <Suspense fallback="waiting">
        <Theme name={next ? 'dark' : 'light'}>
          <Reader suspend={suspend} />
        </Theme>
      </Suspense>
    </ThestralUIProvider>
  )
  const view = render(tree(false))
  expect(committed.current.name).toBe('light')
  await act(async () => {
    startTransition(() => view.rerender(tree(true)))
  })
  expect(committed.current.name).toBe('light')
  expect(view.container.textContent).toBe('Ready')
  // A live subscription can fire before React retries the suspended transition.
  // Check the value synchronously, before a new render could mask a leak.
  act(() => {
    forceUpdateThemes()
    expect(committed.current.name).toBe('light')
  })
  expect(committed.current.name).toBe('light')
  view.rerender(tree(true, false))
  expect(committed.current.name).toBe('dark')
})
test('document theme paints before hydration and SVG, table, select and language hosts survive parsing', async () => {
  const tree = (
    <ThestralUIProvider config={config} defaultTheme="dark" disableInjectCSS>
      <svg>
        <filter>
          <Theme name="light">
            <feGaussianBlur stdDeviation="2" />
          </Theme>
        </filter>
        <Theme name="light">
          <g>
            <path d="M0 1" />
          </g>
        </Theme>
      </svg>
      <table>
        <Theme name="light">
          <tbody>
            <tr>
              <td>Row</td>
            </tr>
          </tbody>
        </Theme>
      </table>
      <select>
        <Theme name="light">
          <option>Option</option>
        </Theme>
      </select>
      <p>
        <FontLanguage body="ja">日本語</FontLanguage>
      </p>
    </ThestralUIProvider>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  const original = container.querySelector('g')
  expect(container.querySelector('.t_dark')).toBeTruthy()
  expect(container.querySelector('svg > g.t_light')).toBe(original)
  expect(container.querySelector('filter > feGaussianBlur.t_light')).toBeTruthy()
  expect(container.querySelector('table > tbody.t_light')).toBeTruthy()
  expect(container.querySelector('select > option.t_light')).toBeTruthy()
  expect(container.querySelector('p .t_lang-body-ja')?.textContent).toBe('日本語')
  const errors: unknown[] = []
  let root!: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, tree, { onRecoverableError: (e) => errors.push(e) })
  })
  expect(errors).toEqual([])
  expect(container.querySelector('g')).toBe(original)
  await act(async () => root.unmount())
})
