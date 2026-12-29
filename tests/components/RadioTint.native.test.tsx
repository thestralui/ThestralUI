import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { render } from '@testing-library/react-native'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  processColor: (color: string) => require('react-native').processColor(color),
}))
beforeEach(() => {
  vi.spyOn(require('react-native'), 'processColor').mockImplementation((value: unknown) =>
    value === '#df2222' ? 0xffdf2222 : undefined
  )
})
afterEach(() => {
  vi.restoreAllMocks()
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'

test.each([0, 8])('selected accent crosses the bridge and clears, gap %s', (gap) => {
  const scene = (accentColor?: string) => (
    <ThestralUIProvider config={config}>
      <RadioGroup native gap={gap} value="a" accentColor={accentColor}>
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const page = render(scene('#df2222'))
  const hosts = () =>
    page.UNSAFE_root.findAllByType(
      (android ? 'MaterialInputView' : 'SystemInputView') as never
    )
  expect(hosts()).toHaveLength(android || gap > 0 ? 2 : 1)
  for (const host of hosts()) {
    expect(host.props.configuration.accentColor).toBe(
      android ? 0xffdf2222 | 0 : 0xffdf2222
    )
  }
  page.rerender(scene())
  for (const host of hosts()) expect(host.props.configuration.accentColor).toBeUndefined()
})

test('an item rendered by a child component inherits the group accent even without a static position', () => {
  function Choice() {
    return <RadioGroup.Item value="a" />
  }
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup native value="a" accentColor="#df2222">
        <Choice />
      </RadioGroup>
    </ThestralUIProvider>
  )
  const host = page.UNSAFE_root.findByType(
    (android ? 'MaterialInputView' : 'SystemInputView') as never
  )
  expect(host.props.configuration.accentColor).toBe(android ? 0xffdf2222 | 0 : 0xffdf2222)
})
