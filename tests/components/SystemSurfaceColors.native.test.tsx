import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  SystemCard,
  SystemListItem,
  ThestralUIProvider,
} from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  processColor: (value: string) =>
    /^#[\da-f]{6}$/i.test(value) ? Number.parseInt('ff' + value.slice(1), 16) : undefined,
}))

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  themes: {
    dark: {
      background: '#102442',
      'background-active': '#193052',
      color: '#f0f4ff',
      'placeholder-color': '#b6c7ee',
    },
    dark_muted: {
      background: '#303030',
      'background-active': '#eaf2ef',
      color: '#ffffff',
      'placeholder-color': '#424242',
    },
    light: {
      background: '#f6fded',
      'background-active': '#162214',
      color: '#142313',
      'placeholder-color': '#eaf2ef',
    },
  },
})

test('iOS cells and cards use the current palette and reject unreadable color pairs', () => {
  const scene = (name: 'dark' | 'dark_muted' | 'light') => (
    <ThestralUIProvider config={config} defaultTheme={name}>
      <SystemListItem title="Profile" subtitle="Description" />
      <SystemCard variant="filled" testID="card">
        <SystemListItem title="Settings" />
      </SystemCard>
    </ThestralUIProvider>
  )
  const page = render(scene('dark'))
  const colors = () => {
    const [plain, nested] = page.UNSAFE_root.findAllByType('SystemListItemView' as never)
    expect(plain.props.configuration.rowBackground).toBe(0)
    expect(nested.props.configuration.rowBackground).toBe(0)
    const card = page.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'card'
    )
    return {
      ...plain.props.configuration,
      card: Object.assign({}, ...[card.props.style].flat(Infinity)).backgroundColor,
    }
  }
  expect(colors()).toMatchObject({
    rowForeground: 0xfff0f4ff,
    rowSecondary: 0xffb6c7ee,
    card: '#193052',
  })
  page.rerender(scene('light'))
  const light = colors()
  expect(light.card).toEqual({ semantic: ['secondarySystemGroupedBackgroundColor'] })
  expect(light).not.toHaveProperty('rowForeground')
  expect(light).not.toHaveProperty('rowSecondary')

  page.rerender(scene('dark_muted'))
  const muted = colors()
  expect(muted).toMatchObject({
    rowForeground: 0xffffffff,
    card: '#303030',
  })
  // White on #303030. The next lower opacity must drop below 4.5:1.
  const luminance = (gray: number) => ((gray / 255 + 0.055) / 1.055) ** 2.4
  const contrast = (alpha: number) =>
    (luminance(48 + (207 * alpha) / 255) + 0.05) / (luminance(48) + 0.05)
  const alpha = muted.rowSecondary >>> 24
  expect(muted.rowSecondary & 0xffffff).toBe(0xffffff)
  expect(alpha).toBeLessThan(255)
  expect(contrast(alpha)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(alpha - 1)).toBeLessThan(4.5)
})
