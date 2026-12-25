import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Input } from '@thestralui/input'
import { LinearGradient } from '@thestralui/linear-gradient'
import { focusFocusable, registerFocusable } from '@thestralui/focusable'
import { afterEach, expect, test, vi } from 'vitest'
import Renderer, { act } from 'react-test-renderer'
import type { ReactNode } from 'react'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android', Version: 31 },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: Renderer.ReactTestRenderer | undefined
async function mount(children: ReactNode) {
  const node = <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(node)
    else tree = Renderer.create(node)
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('a caption never sends focus to the wrong duplicate native ID', () => {
  const first = vi.fn(),
    last = vi.fn()
  const release = registerFocusable('same', { focus: first })
  const remove = registerFocusable('same', { focus: last })
  try {
    focusFocusable('same')
    expect(first).not.toHaveBeenCalled()
    expect(last).not.toHaveBeenCalled()
    release()
    focusFocusable('same')
    expect(last).toHaveBeenCalledOnce()
  } finally {
    release()
    remove()
  }
})
test('Android previous enter hint preserves explicit return-key precedence', async () => {
  const host = () =>
    tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'editor'
    )
  await mount(<Input native testID="editor" enterKeyHint="previous" />)
  expect(host().props.returnKeyType).toBe('previous')
  await mount(<Input native testID="editor" enterKeyHint="previous" returnKeyType="go" />)
  expect(host().props.returnKeyType).toBe('go')
})
test('gradients track vertical layout, diagonal changes, collapse and reopening', async () => {
  const gradient = (x: number) => <LinearGradient end={[x, 1]} colors={['red', 'blue']} />
  const style = (n: Renderer.ReactTestInstance) =>
    Object.assign({}, ...[n.props.style].flat(Infinity))
  const fill = () =>
    tree!.root.find(
      (n) => typeof n.type === 'string' && !!style(n).experimental_backgroundImage
    )
  const paint = () => JSON.stringify(style(fill()).experimental_backgroundImage)
  const layout = (width: number, height: number) =>
    act(async () => {
      fill().props.onLayout({ nativeEvent: { layout: { width, height } } })
    })
  await mount(gradient(0))
  await layout(200, 100)
  await mount(gradient(1))
  expect(paint()).toContain('116.565')
  await layout(200, 0)
  await mount(gradient(0))
  await layout(200, 100)
  expect(paint()).toContain('180')
})
