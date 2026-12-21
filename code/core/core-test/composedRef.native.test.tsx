import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { createRef, type ComponentRef } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('moving a selected ref between mounted siblings works in either order', async () => {
  const selection = createRef<ComponentRef<typeof View>>()
  const options = (selected: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      {['ar', 'en'].map((id) => (
        <View key={id} testID={id} ref={id === selected ? selection : undefined} />
      ))}
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(options('en'), {
        createNodeMock: ({ props }) => ({ id: (props as { testID?: string }).testID }),
      })
    })
    expect(selection.current).toMatchObject({ id: 'en' })
    await act(async () => tree.update(options('ar')))
    expect(selection.current).toMatchObject({ id: 'ar' })
    await act(async () => tree.update(options('en')))
    expect(selection.current).toMatchObject({ id: 'en' })
    await act(async () => tree.update(options('')))
    expect(selection.current).toBeNull()
  } finally {
    if (tree) await act(async () => tree.unmount())
  }
})
