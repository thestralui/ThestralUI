import { Adapt, useAdaptTarget, type AdaptTarget } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, View } from '@thestralui/core'
import { Select } from '@thestralui/select'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { useSheetOpenState } from '../sheet/src/useSheetOpenState'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the Select viewport stays in the adapted sheet until the close completes', async () => {
  let target!: AdaptTarget
  function Destination() {
    target = useAdaptTarget()!
    return (
      <View testID="destination">
        <Adapt.Contents />
      </View>
    )
  }
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Select open={open}>
        <Adapt when>
          <Destination />
        </Adapt>
        <Select.Content>
          <Select.Viewport testID="options">
            <View />
          </Select.Viewport>
        </Select.Content>
      </Select>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(true))
    })
    const options = () =>
      tree.root
        .findByProps({ testID: 'destination' })
        .findAllByProps({ testID: 'options' })
    expect(options().length).toBeGreaterThan(0)
    await act(async () => tree.update(scene(false)))
    expect(options().length).toBeGreaterThan(0)
    await act(async () =>
      target.handoff.onTransition({ phase: 'end', cause: 'close', finished: true })
    )
    expect(options()).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a drawn Sheet stays open when its owner declines a close request', async () => {
  const onOpenChange = vi.fn()
  let state!: ReturnType<typeof useSheetOpenState>
  function Sheet() {
    state = useSheetOpenState({ open: true, onOpenChange })
    return null
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(<Sheet />)
    })
    await act(async () => state.setOpen(false))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(state.open).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})
