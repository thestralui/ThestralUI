import { createRef, useImperativeHandle } from 'react'
import { Adapt, useAdaptTarget, type AdaptTarget } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, View } from '@thestralui/core'
import { Select } from '@thestralui/select'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { useSheetOpenState } from '../sheet/src/useSheetOpenState'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the Select viewport stays in the adapted sheet until the close completes', async () => {
  const target = createRef<AdaptTarget>()
  function Destination() {
    const current = useAdaptTarget()!
    useImperativeHandle(target, () => current, [current])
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
      target.current!.handoff.onTransition({
        phase: 'end',
        cause: 'close',
        finished: true,
      })
    )
    expect(options()).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a drawn Sheet stays open when its owner declines a close request', async () => {
  const onOpenChange = vi.fn()
  const state = createRef<ReturnType<typeof useSheetOpenState>>()
  function Sheet() {
    const current = useSheetOpenState({ open: true, onOpenChange })
    useImperativeHandle(state, () => current, [current])
    return null
  }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(<Sheet />)
    })
    await act(async () => state.current!.setOpen(false))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(state.current!.open).toBe(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})

import { createChangeEventDetails } from '@thestralui/core'
test.each([
  ['escape-key', false, 'escape-key'],
  ['keyboard', false, 'keyboard'],
  ['outside-press', false, 'outside-press'],
  ['trigger-press', true, 'trigger-press'],
  ['item-press', false, 'item-press'],
  ['sheet-snap', false, 'outside-press'],
  ['native-dismiss', false, 'outside-press'],
  ['native-change', true, 'trigger-press'],
] as const)(
  'an adapted Select preserves %s and its cancellation',
  async (cause, nextOpen, reason) => {
    const onOpenChange = vi.fn((_open, details) => details.cancel())
    const sheet = createRef<ReturnType<typeof useSheetOpenState>>()
    function Target() {
      const state = useSheetOpenState({})
      useImperativeHandle(sheet, () => state, [state])
      return null
    }
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <Select defaultOpen={!nextOpen} onOpenChange={onOpenChange}>
              <Adapt when>
                <Target />
              </Adapt>
            </Select>
          </ThestralUIProvider>
        )
      })
      const event = { type: cause }
      const trigger = { id: 'sheet' }
      const details = createChangeEventDetails(cause, event, trigger)
      await act(async () => sheet.current!.setOpen(nextOpen, details))
      expect(onOpenChange).toHaveBeenCalledWith(
        nextOpen,
        expect.objectContaining({
          reason,
          event: cause === reason ? event : details,
          trigger,
        })
      )
      expect(details.isCanceled).toBe(true)
      expect(sheet.current!.open).toBe(!nextOpen)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
