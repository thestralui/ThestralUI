import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Glass } from '@thestralui/glass'
import { ContextMenu, GlassButton, type MenuItem } from '@thestralui/glass/action'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const base = getDefaultThestralUIConfig('web')
const config = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
    light: { ...base.themes.light, color: '#141315', background: '#eeeef0' },
    dark: { ...base.themes.dark, color: '#e3ebf3', background: 'rgba(2, 10, 26, 0.25)' },
  },
})
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const calls: string[] = []
const action = (title: string) => ({ id: title, title, onPress: () => calls.push(title) })
const menu: MenuItem[] = [
  {
    id: 'options',
    type: 'group',
    title: 'Options',
    items: [
      action('Rename'),
      { ...action('Archive'), disabled: true },
      action('Duplicate'),
      action('Share'),
    ],
  },
]
export function render(
  mode:
    | 'menu'
    | 'nested'
    | 'veto'
    | 'icon'
    | 'appearance'
    | 'warning'
    | 'opaque'
    | 'theme'
) {
  const control =
    mode === 'appearance' || mode === 'warning' || mode === 'opaque' ? (
      <Glass
        id="surface"
        materialAppearance="dark"
        theme={mode === 'opaque' ? 'light' : 'dark'}
        tint="background"
      />
    ) : mode === 'icon' ? (
      <GlassButton
        systemImage="plus"
        systemImageSize={22}
        accessibilityLabel="Add note"
      />
    ) : (
      <GlassButton
        title="Actions"
        menu={menu}
        theme={mode === 'theme' ? 'dark' : undefined}
        menuTrigger={mode === 'nested' || mode === 'veto' ? 'longPress' : undefined}
        onContextMenu={(event) => {
          calls.push('context')
          if (mode === 'veto') event.preventDefault()
        }}
      />
    )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <div style={{ padding: 36, width: 190 }}>
          {mode === 'nested' ? (
            <ContextMenu items={[action('Outer')]}>{control}</ContextMenu>
          ) : (
            control
          )}
        </div>
      </ThestralUIProvider>
    )
  )
}
