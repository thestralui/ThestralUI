import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function render(child: React.ReactNode) {
  const app = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
}
const host = () => tree!.root.findByType('MaterialInputView' as never)
const token = () => host().props.configuration.stepContext
const send = async (stepContext: string, previousValue: string, value: string) => {
  await act(async () =>
    host().props.onInputChange({
      nativeEvent: { stepContext, previousValue, value, inputID: '' },
    })
  )
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('queued edits cannot activate a recycled switch with the same value', async () => {
  const change = vi.fn()
  await render(<Switch native checked={false} id="alice" />)
  const alice = token()
  await render(<Switch native checked={false} id="bob" onCheckedChange={change} />)
  await send(alice, 'false', 'true')
  expect(change).not.toHaveBeenCalled()
  await send(token(), 'false', 'true')
  expect(change).toHaveBeenCalledWith(true)
})

test('two native toggles remain ordered across an intervening owner commit', async () => {
  const change = vi.fn()
  await render(
    <Switch native id="alerts" defaultChecked={false} onCheckedChange={change} />
  )
  const old = token()
  await send(old, 'false', 'true')
  expect(host().props.configuration.value).toBe('true')
  await send(old, 'true', 'false')
  expect(change.mock.calls).toEqual([[true], [false]])
  await send(old, 'true', 'false')
  expect(change).toHaveBeenCalledTimes(2)
})

test('a native slider keeps later samples from an acknowledged drag', async () => {
  const change = vi.fn()
  await render(<Slider native defaultValue={[5]} onValueChange={change} />)
  const old = token()
  await send(old, '5', '6.0')
  expect(host().props.configuration.value).toBe('6')
  await send(old, '6.0', '8.0')
  expect(change.mock.calls).toEqual([[[6]], [[8]]])
})

test('a rejected switch edit cannot restart its old chain', async () => {
  const change = vi.fn()
  await render(<Switch native id="alerts" checked={false} onCheckedChange={change} />)
  const old = token()
  await send(old, 'false', 'true')
  await send(old, 'true', 'false')
  await send(old, 'false', 'true')
  expect(change.mock.calls).toEqual([[true]])
})
