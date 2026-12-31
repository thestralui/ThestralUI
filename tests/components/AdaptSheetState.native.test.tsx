import { installTestPortal } from './nativePortalFixture'
import { createContext, createRef, useContext, useImperativeHandle } from 'react'
import {
  Adapt,
  useAdaptTarget,
  type AdaptTarget,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI, View } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { getPortal } from 'thestralui/native'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { useSheetOpenState } from '@thestralui/ui/components/overlays/sheet/use-sheet-open-state'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('an adapted Dialog lays its live content out in the sheet with Teleport', async () => {
  const previous = getPortal().state
  installTestPortal({
    Portal: 'TeleportItem',
    PortalHost: 'TeleportHost',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  const RecordHeight = createContext(0)
  function RecordBody() {
    return <View testID="record" height={useContext(RecordHeight)} />
  }
  const scene = (revision: number) => (
    <ThestralUIProvider config={config}>
      <Dialog open>
        <Adapt when>
          <View testID="sheet">
            <Adapt.Contents />
          </View>
        </Adapt>
        <Dialog.Portal>
          <RecordHeight value={100 + revision}>
            <Dialog.Content>
              <RecordBody />
            </Dialog.Content>
          </RecordHeight>
        </Dialog.Portal>
      </Dialog>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(0))
    })
    const sheet = tree.root.findByProps({ testID: 'sheet' })
    const host = sheet.findByType('TeleportHost' as never)
    const source = tree.root.findByType('TeleportItem' as never)
    expect(source.props.hostName).toBe(host.props.name)
    const record = () => source.findByProps({ testID: 'record' })
    const instance = record()
    expect(record().props.height).toBe(100)
    const slot = sheet.find(
      (node) => typeof node.type === 'string' && node.props.onLayout
    )
    const body = source.find(
      (node) => typeof node.type === 'string' && node.props.onLayout
    )
    await act(async () => {
      slot.props.onLayout({ nativeEvent: { layout: { width: 370, height: 0 } } })
      body.props.onLayout({ nativeEvent: { layout: { width: 370, height: 100 } } })
    })
    expect(body.props.style.width).toBe(370)
    expect(slot.props.style.height).toBe(100)
    await act(async () => tree.update(scene(1)))
    expect(record()).toBe(instance)
    expect(record().props.height).toBe(101)
    await act(async () => {
      body.props.onLayout({ nativeEvent: { layout: { width: 370, height: 101 } } })
    })
    expect(slot.props.style.height).toBe(101)
  } finally {
    await act(async () => tree?.unmount())
    getPortal().set(previous)
    vi.unstubAllGlobals()
  }
})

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

import { createChangeEventDetails } from 'thestralui/styling'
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

test('adapted Select options participate in sheet layout and receive presses with Teleport', async () => {
  const previous = getPortal().state
  const changed = vi.fn()
  const opened = vi.fn()
  installTestPortal({
    Portal: 'TeleportItem',
    PortalHost: 'TeleportHost',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Select open value="one" onValueChange={changed} onOpenChange={opened}>
            <Adapt when>
              <View testID="sheet">
                <Adapt.Contents />
              </View>
            </Adapt>
            <Select.Content>
              <Select.Viewport>
                <Select.Item value="one">One</Select.Item>
                <Select.Item value="two" testID="option">
                  Two
                </Select.Item>
              </Select.Viewport>
            </Select.Content>
          </Select>
        </ThestralUIProvider>
      )
    })
    // A named Teleport can paint options outside its zero-height host.
    // Only rows laid out in the sheet contribute to its hit and scroll area.
    const sheet = tree.root.findByProps({ testID: 'sheet' })
    const option = sheet.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'option'
    )
    await act(async () => {
      option.props.onResponderGrant(pressEvent())
      option.props.onResponderRelease(pressEvent())
    })
    expect(changed.mock.calls[0]?.[0]).toBe('two')
    expect(opened).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'item-press' })
    )
  } finally {
    await act(async () => tree?.unmount())
    getPortal().set(previous)
    vi.unstubAllGlobals()
  }
})
