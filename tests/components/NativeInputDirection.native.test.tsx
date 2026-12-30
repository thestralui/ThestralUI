import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { DirectionProvider } from 'thestralui/hooks'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const I18nManager = vi.hoisted(() => ({ isRTL: false }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager,
  Platform: {
    OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios',
    Version: process.env.TEST_NATIVE_PLATFORM === 'android' ? 31 : 26,
  },
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let tree: ReactTestRenderer | undefined

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  I18nManager.isRTL = false
})

function style(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

test.each([
  { rtl: true, dir: undefined },
  { rtl: true, dir: 'rtl' },
  { rtl: true, dir: 'ltr' },
  { rtl: false, dir: 'rtl' },
] as const)(
  'native inputs in an RTL=$rtl app mirror rows once with dir=$dir',
  async ({ rtl, dir }) => {
    I18nManager.isRTL = rtl
    const choices = (
      <>
        <ToggleGroup.Item value="a">A</ToggleGroup.Item>
        <ToggleGroup.Item value="b">B</ToggleGroup.Item>
      </>
    )
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <ToggleGroup native dir={dir} type="single" testID="single">
            {choices}
          </ToggleGroup>
          <ToggleGroup native dir={dir} type="multiple" testID="multiple">
            {choices}
          </ToggleGroup>
          <Select native dir={dir} defaultValue="a">
            <Select.Item value="a">A</Select.Item>
          </Select>
          <Select native multiple dir={dir} defaultValue={[]}>
            <Select.Item value="a">A</Select.Item>
          </Select>
          <DirectionProvider dir="ltr">
            <ToggleGroup native type="single" testID="scoped">
              {choices}
            </ToggleGroup>
          </DirectionProvider>
        </ThestralUIProvider>
      )
    })
    const root = tree!.root
    const host = (testID: string) =>
      root.find((node) => typeof node.type === 'string' && node.props.testID === testID)
    const inputs = root.findAllByType(
      (android ? 'MaterialInputView' : 'SystemInputView') as never
    )
    const picker = inputs.find(
      (node) => node.props.configuration.kind === (android ? 'picker' : 'menu')
    )!
    expect(picker.props.configuration.direction).toBe(dir)
    expect(host('single').props.configuration.direction).toBe(dir)
    expect(host('scoped').props.configuration.direction).toBe('ltr')
    if (android) {
      expect(host('multiple').props.configuration.direction).toBe(dir)
    } else {
      expect(style(host('multiple')).flexDirection).toBe('row')
      expect(style(host('multiple')).direction).toBe(dir)
    }
    const checkbox = inputs.find((node) => node.props.configuration.kind === 'checkbox')!
    expect(checkbox.props.configuration.direction).toBe(dir)
    let row = checkbox.parent
    while (row && typeof row.type !== 'string') row = row.parent
    expect(style(row!).flexDirection).toBe('row')
    expect(style(row!).direction).toBe(dir)
  }
)
