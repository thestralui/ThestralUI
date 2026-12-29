import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Theme, ThestralUIProvider, View } from 'thestralui/styling'
import { ThemeUpdate } from '../../packages/thestralui/src/setup/styling/theme-update'
import { type ReactNode, useState } from 'react'
import { View as Host } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const screen = (child: ReactNode) => (
  <ThestralUIProvider config={config} defaultTheme="dark">
    {child}
  </ThestralUIProvider>
)
const handle = {}
async function mount(child: ReactNode) {
  await act(async () => {
    tree = create(screen(child), { createNodeMock: () => handle })
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
test.each(['active', 'disabled', 'disable-child-theme', 'empty update'] as const)(
  'the %s boundary forwards the host ref',
  async (mode) => {
    const owner = vi.fn(),
      child = vi.fn()
    const content = <Host ref={child} />
    await mount(
      mode === 'empty update' ? (
        <ThemeUpdate ref={owner}>{content}</ThemeUpdate>
      ) : (
        <Theme
          disable={mode === 'disabled'}
          disable-child-theme={mode === 'disable-child-theme'}
          name="red"
          ref={owner}
        >
          {content}
        </Theme>
      )
    )
    expect.soft(owner).toHaveBeenCalledWith(handle)
    expect(child).toHaveBeenCalledWith(handle)
  }
)
test.each(['disable', 'shallow'] as const)(
  'toggling %s keeps an editor mounted',
  async (key) => {
    let mounts = 0
    function Editor() {
      useState(() => ++mounts)
      return <Host />
    }
    function child(value: boolean) {
      return (
        <Theme name="red" {...{ [key]: value }}>
          <View>
            <Editor />
          </View>
        </Theme>
      )
    }
    await mount(child(false))
    await act(async () => tree!.update(screen(child(true))))
    expect(mounts).toBe(1)
  }
)
test('a shallow boundary themes its direct child only', async () => {
  const root = await mount(
    <Theme name="red" shallow>
      <View testID="direct" backgroundColor="background">
        <View testID="nested" backgroundColor="background" />
      </View>
    </Theme>
  )
  const bg = (id: string) =>
    Object.assign(
      {},
      ...[
        root.find((n) => typeof n.type === 'string' && n.props.testID === id).props.style,
      ].flat(Infinity)
    ).backgroundColor
  expect(bg('direct')).toBe('darkred')
  expect(bg('nested')).toBe('#000')
})
