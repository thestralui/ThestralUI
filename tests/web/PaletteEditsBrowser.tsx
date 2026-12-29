import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  Theme,
  insertStyleRules,
  createVariable,
} from 'thestralui/styling'
import { createVariables } from '@thestralui/ui/styling/createVariables'
import { ThemeUpdate } from 'thestralui'
import { createThemeUpdateState } from 'thestralui/styling'
import { Portal } from 'thestralui/unstyled'
import { addTheme, replaceTheme, mutateThemes } from 'thestralui/styling'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
const base = getDefaultThestralUIConfig('web')
const config = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
    light: {
      ...base.themes.light,
      background: '#eeeeee',
      color: '#112233',
      distance: '20px',
      paddingExtent: '5px',
      stretchScale: 0.25,
      zoomScale: 2,
    },
    dark: { ...base.themes.dark, background: '#111111', color: '#ffffff' },
    archive: { color: '#032109', background: '#542545', distance: 32, zoomScale: 3 },
  },
})
const root = createRoot(document.body.appendChild(document.createElement('main')))
export function mount(mode: string, value = '#778899') {
  const text = (
    <div id="status" style={{ color: 'var(--color)', background: 'var(--background)' }}>
      Current palette
    </div>
  )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        {mode === 'debug' ? (
          <Theme name="dark" debug="visualize">
            {text}
          </Theme>
        ) : mode === 'portal' ? (
          <ThemeUpdate {...{ background: '#cc0000' }}>
            <Theme name="dark">
              {text}
              <Portal>
                <div id="copy" style={{ background: 'var(--background)' }}>
                  Portal
                </div>
              </Portal>
            </Theme>
          </ThemeUpdate>
        ) : mode === 'units' ? (
          <ThemeUpdate {...{ paddingExtent: 'zoomScale', stretchScale: 'distance' }}>
            <div
              id="units"
              style={{
                paddingTop: 'var(--paddingExtent)',
                flexGrow: 'var(--stretchScale)',
              }}
            >
              Scale
            </div>
          </ThemeUpdate>
        ) : mode === 'archive' ? (
          <Theme name={'archive' as React.ComponentProps<typeof Theme>['name']}>
            {text}
          </Theme>
        ) : (
          <ThemeUpdate {...{ background: value }}>{text}</ThemeUpdate>
        )}
      </ThestralUIProvider>
    )
  )
}
export function unmount() {
  flushSync(() => root.unmount())
}
export function classify() {
  const values = { values: { background: '#78abcd' } }
  const first = createThemeUpdateState(values, 'first')
  const second = createThemeUpdateState(values, 'second')
  return [first.className, second.className]
}
export function aliases() {
  const tokens = createVariables({ '1.5': 14, '1--5': 18 }, 't-space')
  const long = 'readable-property-in-a-deeply-nested-token-ladder'
  const variable = createVariable({ key: long, name: long, val: 44 })
  const el = document.createElement('div')
  el.style.setProperty('--' + variable.name, '44px')
  el.style.height = variable.variable!
  document.body.appendChild(el)
  return [tokens['1.5'].name, tokens['1--5'].name, el.offsetHeight]
}
export function edit() {
  addTheme({ name: 'silent', theme: { color: '#122333' }, insertCSS: false })
  mutateThemes({
    batch: true,
    themes: [
      { name: 'ab', theme: { color: 'blue' } },
      { name: 'c', theme: { color: 'red' } },
    ],
  })
  mutateThemes({
    batch: true,
    themes: [
      { name: 'a', theme: { color: 'purple' } },
      { name: 'bc', theme: { color: 'green' } },
    ],
  })
  replaceTheme({ name: 'archive', theme: { color: '#102030' } })
}
export function reject() {
  const insert = (css: string) =>
    insertStyleRules({ audit: ['color', '', '_audit', undefined, [css]] })
  insert('}')
  insert('._audit { color: rgb(1, 2, 3) }')
  const el = document.createElement('div')
  el.className = '_audit'
  document.body.appendChild(el)
  return getComputedStyle(el).color
}
export function updates() {
  for (let i = 0; i < 75; i++) mount('edits', 'rgb(' + i + ', 100, 200)')
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter((rule) => rule.cssText.includes('.tvar_')).length
}
