import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { act, cleanup, render } from '@testing-library/react'
import { useContext, useLayoutEffect, Suspense, startTransition } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import {
  createThestralUI,
  createVariable,
  Theme,
  ThestralUIProvider,
  FontLanguage,
  installThestralUIConfig,
} from 'thestralui/styling'
import { getThemeProxied } from '@thestralui/ui/styling/theme/getThemeProxied'
import {
  forceUpdateThemes,
  ThemeStateContext,
} from '@thestralui/ui/styling/theme/useThemeState'
import {
  scanAllSheets,
  updateRules,
} from '../../packages/thestralui/src/setup/styling/helpers/insertStyleRule'
const base = getDefaultThestralUIConfig()
const key = 'theme key with spaces and a very long name that must be hashed'
function documentConfig(shouldAddPrefersColorThemes: boolean) {
  return createThestralUI({
    ...base,
    settings: {
      ...base.settings,
      addThemeClassName: 'html',
      shouldAddPrefersColorThemes,
    },
    themes: {
      light: { color: 'red', [key]: 7, zIndex: 7 },
      dark: { color: 'blue', [key]: 9 },
    },
  })
}
const config = documentConfig(true)
afterEach(cleanup)
// Exercise the same scanner as a real CSS-only client, including when
// comparing against versions that bypassed stylesheet reads in test mode.
function readPalettes(...sources: string[]) {
  const sheets = sources.map((css) => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    return style
  })
  vi.stubEnv('NODE_ENV', 'development')
  try {
    return scanAllSheets(true) ?? []
  } finally {
    vi.unstubAllEnvs()
    sheets.forEach((sheet) => sheet.remove())
  }
}

test.each([
  [
    'a long unrelated prefix',
    '.x{color:red}'.repeat(8002) + ':root .t_day, .tm_xxt {--fg:navy}',
  ],
  ['a body selector', 'body.t_day, .tm_xxt {--fg:navy}'],
  ['a reordered marker', '.tm_xxt, :root .t_day {--fg:navy}'],
])('finds a theme following %s', (_, css) => {
  expect(readPalettes(css).find((t) => t.names.includes('day'))?.theme.fg.val).toBe(
    'navy'
  )
})

test('a Unicode theme survives a conventional root selector', () => {
  expect(readPalettes(':root .t_夜, .tm_xxt {--fg:navy}')[0]?.names).toEqual(['夜'])
})

test('later declarations on one sheet replace a property without losing its siblings', () => {
  const theme = readPalettes(
    ':root .t_day, .tm_xxt {--fg:red;--bg:blue} :root .t_day, .tm_xxt {--fg:navy}'
  )[0]?.theme
  expect([theme?.fg.val, theme?.bg.val]).toEqual(['navy', 'blue'])
})

test('a second stylesheet adds a palette without replacing the first', () => {
  const found = readPalettes(
    ':root .t_day, .tm_xxt {--fg:blue}',
    ':root .t_night, .tm_xxt {--fg:white}'
  )
  expect(found.flatMap((t) => t.names)).toEqual(['day', 'night'])
})

test('the provider uses the body font when no default font was specified', () => {
  const implicit = createThestralUI({
    ...base,
    settings: { ...base.settings, defaultFont: undefined },
  })
  try {
    const view = render(
      <ThestralUIProvider config={implicit}>
        <span>Body copy</span>
      </ThestralUIProvider>
    )
    expect(view.getByText('Body copy').closest('.font_body')).not.toBeNull()
  } finally {
    installThestralUIConfig(config)
  }
})

test('collecting the same sheet twice resolves aliases against the current tokens', () => {
  const sheet = document.createElement('style')
  const ink = (val: string) => createVariable({ key: 'ink', name: 'ink', val })
  sheet.textContent = `:root .t_day, .tm_xxt {--fg:var(--${ink('navy').name})}`
  document.head.append(sheet)
  vi.stubEnv('NODE_ENV', 'development')
  try {
    const read = (value: string) =>
      scanAllSheets(true, { ...config.tokens, color: { ink: ink(value) } })?.find(
        (palette) => palette.names.includes('day')
      )?.theme.fg.val
    expect(read('navy')).toBe('navy')
    expect(read('teal')).toBe('teal')
  } finally {
    vi.unstubAllEnvs()
    sheet.remove()
  }
})

test.each(['level', key])('restores the authored numeric value for %s', (name) => {
  const generated = createThestralUI({ ...base, themes: { light: { [name]: 7 } } })
  try {
    const palette = readPalettes(generated.getCSS()).find((t) =>
      t.names.includes('light')
    )
    expect(palette?.theme[name]?.val).toBe(7)
  } finally {
    installThestralUIConfig(config)
  }
})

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
    expect(themes[0].theme.zIndex.val).toBe(7)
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
test('document theme paints before hydration and SVG, table, select and language hosts survive parsing', () =>
  checkDocumentPaint(false))

test('media rules paint the document without pinning a scheme during hydration', () =>
  checkDocumentPaint(true))

async function checkDocumentPaint(useMedia: boolean) {
  const documentTheme = documentConfig(useMedia)
  const tree = (
    <ThestralUIProvider config={documentTheme} defaultTheme="dark" disableInjectCSS>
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
  if (useMedia) {
    // Explicit child themes still pin light. Only the document root defers to CSS.
    const scope = container.querySelector('._dsp_contents')!
    expect(scope.classList.contains('t_light')).toBe(false)
    expect(scope.classList.contains('t_dark')).toBe(false)
    expect(documentTheme.getCSS()).toContain('@media(prefers-color-scheme:dark)')
    expect(documentTheme.getCSS()).toContain('@media(prefers-color-scheme:light)')
  } else {
    expect.soft(container.querySelector('.t_dark')).toBeTruthy()
  }
  expect.soft(container.querySelector('svg > g.t_light')).toBe(original)
  expect.soft(container.querySelector('filter > feGaussianBlur.t_light')).toBeTruthy()
  expect.soft(container.querySelector('table > tbody.t_light')).toBeTruthy()
  expect.soft(container.querySelector('select > option.t_light')).toBeTruthy()
  expect.soft(container.querySelector('p .t_lang-body-ja')?.textContent).toBe('日本語')
  const errors: unknown[] = []
  const warnings = vi.spyOn(console, 'error')
  let root: ReturnType<typeof hydrateRoot> | undefined
  try {
    await act(async () => {
      root = hydrateRoot(container, tree, { onRecoverableError: (e) => errors.push(e) })
    })
    expect(errors).toEqual([])
    expect(warnings).not.toHaveBeenCalled()
    expect(container.querySelector('g')).toBe(original)
  } finally {
    warnings.mockRestore()
    await act(async () => root?.unmount())
    installThestralUIConfig(config)
  }
}
