import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text, ThestralUIProvider, View } from 'thestralui/styling'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let tree: ReactTestRenderer | undefined
async function render(child: React.ReactNode) {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
})

test('a native radio beside a label has a main-axis size before measurement', async () => {
  const root = await render(
    <View alignItems="flex-start">
      <RadioGroup native>
        <View flexDirection="row">
          <RadioGroup.Item id="daily" value="daily" />
          <Text>Daily</Text>
        </View>
      </RadioGroup>
    </View>
  )
  const radio = root.findByType(
    (android ? 'MaterialInputView' : 'SystemInputView') as never
  )
  const style = Object.assign({}, ...[radio.props.style].flat(Infinity))
  expect(style.width ?? style.minWidth).toBeGreaterThanOrEqual(android ? 48 : 44)
})

test('a native progress frame has a shrinkable width next to a caption', async () => {
  const root = await render(
    <View width={144} flexDirection="row">
      <Text>Upload</Text>
      <Progress native value={40} />
    </View>
  )
  const bar = root.findByType(
    (android ? 'MaterialProgressView' : 'SystemProgressView') as never
  )
  let frame = bar.parent
  while (frame && typeof frame.type !== 'string') frame = frame.parent
  const style = Object.assign({}, ...[frame!.props.style].flat(Infinity))
  expect(style).toMatchObject({ width: '100%', flexShrink: 1 })
})
