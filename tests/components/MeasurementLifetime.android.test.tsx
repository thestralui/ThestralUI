import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { focusFocusable, registerFocusable } from 'thestralui/unstyled'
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
function nativeGradient() {
  const gradient = (x: number) => (
    <LinearGradient start={[0, 0]} end={[x, 1]} colors={['red', 'blue']} />
  )
  const style = (n: Renderer.ReactTestInstance) =>
    Object.assign({}, ...[n.props.style].flat(Infinity))
  const fill = () =>
    tree!.root.find(
      (n) => typeof n.type === 'string' && !!style(n).experimental_backgroundImage
    )
  const paint = () => JSON.stringify(style(fill()).experimental_backgroundImage)
  const layout = (width: number, height: number) =>
    act(async () => {
      fill().props.onLayout?.({ nativeEvent: { layout: { width, height } } })
    })
  return { gradient, paint, layout }
}

test('a fixed rectangle paints its diagonal before the first Android layout', async () => {
  const { paint } = nativeGradient()
  await mount(
    <LinearGradient
      key="fixed"
      width={200}
      height={100}
      end={[1, 1]}
      colors={['red', 'blue']}
    />
  )
  expect(paint()).toContain('135deg')
})

test('a fixed rectangle paints its diagonal before the first Android layout from an explicit corner', async () => {
  const { paint } = nativeGradient()
  await mount(
    <LinearGradient
      key="fixed"
      width={200}
      height={100}
      start={[0, 0]}
      end={[1, 1]}
      colors={['red', 'blue']}
    />
  )
  expect(paint()).toContain('116.565')
})

test('gradients track vertical layout before switching to diagonal', async () => {
  const { gradient, paint, layout } = nativeGradient()
  await mount(gradient(0))
  await layout(200, 100)
  await mount(gradient(1))
  expect(paint()).toContain('116.565')
})

test('collapsed gradients reopen with the new vertical direction', async () => {
  const { gradient, paint, layout } = nativeGradient()
  await mount(gradient(1))
  await layout(200, 100)
  await layout(200, 0)
  await mount(gradient(0))
  await layout(200, 100)
  expect(paint()).toContain('180')
})

test('native recovery removes authored positions from replacement gradient stops', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const { paint } = nativeGradient()
    const scene = (first: string) => (
      <LinearGradient colors={[first, 'blue']} locations={[0.2, 0.7]} />
    )
    await mount(scene('red'))
    expect(paint()).toContain('positions')
    await mount(scene(''))
    expect(error).toHaveBeenCalledWith(expect.stringContaining('invalid color'))
    expect(paint()).toContain('linear-gradient')
    expect(paint()).not.toContain('positions')
  } finally {
    error.mockRestore()
  }
})
