import { installTestPortal } from './nativePortalFixture'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getNativeCapabilities,
  Theme,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { ResetPresence, usePresence } from 'thestralui/hooks'
import { Dialog, type DialogProps } from '@thestralui/ui/components/overlays/dialog/index'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { getPortal } from 'thestralui/native'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Portal, PortalHost, PortalItem, PortalProvider } from 'thestralui/unstyled'
import { Dialog as StyledDialog, Popover as StyledPopover } from 'thestralui'
import type { ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { expect, onTestFinished, test, vi } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const events = vi.hoisted(() => ({
  focus: vi.fn(),
  back: vi.fn(() => ({ remove() {} })),
}))
vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Platform: { ...rn.Platform, OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios' },
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
    findNodeHandle: (source: unknown) => (source === launcher ? 42 : null),
    AccessibilityInfo: { ...rn.AccessibilityInfo, sendAccessibilityEvent: events.focus },
    BackHandler: { addEventListener: events.back },
  }
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'
const host = android ? 'MaterialDialogView' : 'PresentationContentView'
const other = android ? 'ios' : 'android'
const launcher = { focus() {} }

async function mount(element: ReactNode, settings = config) {
  let tree!: ReactTestRenderer
  const scene = (children: ReactNode) => (
    <ThestralUIProvider config={settings}>
      <PortalProvider shouldAddRootHost>
        <View testID="card" width={160}>
          {children}
        </View>
      </PortalProvider>
    </ThestralUIProvider>
  )
  events.focus.mockClear()
  events.back.mockClear()
  onTestFinished(async () => {
    await act(async () => tree?.unmount())
  })
  await act(async () => {
    tree = create(scene(element), {
      createNodeMock: ({ props }) =>
        (props as { testID?: string }).testID === 'launcher' ? launcher : null,
    })
  })
  return {
    hosts: () => tree.root.findAll((node) => isNativeHost(node, host)),
    byId: (id: string) =>
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === id
      ),
    update: async (next: ReactNode) => {
      await act(async () => tree.update(scene(next)))
    },
  }
}

function dialog(props: DialogProps) {
  return (
    <Dialog {...props}>
      <Dialog.Trigger testID="launcher" />
      <Dialog.Portal>
        <Dialog.Overlay testID="drawn-overlay" />
        <Dialog.Content testID="panel" aria-label="Edit trip">
          <View testID="editor" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

function requestClose(window: ReactTestInstance) {
  if (android) {
    window.props.onRequestClose()
    window.props.onDismiss()
  } else {
    window.props.onRemoved({ nativeEvent: { interactive: true } })
  }
}

test.each([undefined, other] as const)(
  'Dialog native=%s keeps the drawn overlay and content',
  async (native) => {
    const app = await mount(dialog({ native, defaultOpen: true }))
    expect(app.hosts()).toHaveLength(0)
    expect(app.byId('editor')).toHaveLength(1)
    expect(app.byId('drawn-overlay')).toHaveLength(1)
  }
)

export async function checkDrawnDialogWidth() {
  const scene = (width?: number | '75%') => (
    <StyledDialog open>
      <StyledDialog.Portal>
        <StyledDialog.Content testID="panel" width={width}>
          <StyledDialog.Title>Record settings</StyledDialog.Title>
          <StyledDialog.Close>Done</StyledDialog.Close>
        </StyledDialog.Content>
      </StyledDialog.Portal>
    </StyledDialog>
  )
  const app = await mount(scene())
  for (const width of [undefined, 240, '75%'] as const) {
    if (width != null) await app.update(scene(width))
    const [panel] = app.byId('panel')
    let viewport = panel.parent
    while (viewport && viewport.props.keyboardShouldPersistTaps !== 'handled')
      viewport = viewport.parent
    const style = (node: ReactTestInstance) =>
      Object.assign({}, ...[node.props.style].flat(Infinity))
    expect(style(viewport!)).toMatchObject({ maxWidth: '90%', maxHeight: '100%' })
    expect(style(panel).maxWidth).toBe('100%')
    if (width === '75%') {
      expect(style(viewport!).width).toBe(width)
      expect(style(panel).width).toBe('100%')
    } else {
      expect(style(panel).width).toBe(width)
    }
  }
}

test.each([undefined, other] as const)(
  'Popover native=%s keeps its in-app content',
  async (native) => {
    const app = await mount(
      <Popover native={native} defaultOpen>
        <Popover.Trigger testID="launcher" />
        <Popover.Content>
          <View testID="editor" />
        </Popover.Content>
      </Popover>
    )
    expect(app.hosts()).toHaveLength(0)
    expect(app.byId('editor')).toHaveLength(1)
  }
)

test('a default-open popover anchors to the mounted trigger before the first press', async () => {
  if (android) {
    const material = getNativeCapabilities().modules.ThestralMaterialControls
    const previous = material.anchoredPopovers
    material.anchoredPopovers = true
    onTestFinished(() => {
      material.anchoredPopovers = previous
    })
  }
  const app = await mount(
    <Popover native defaultOpen>
      <Popover.Trigger testID="launcher">
        <View />
      </Popover.Trigger>
      <Popover.Content>
        <View testID="body" />
      </Popover.Content>
    </Popover>
  )
  const host = app.hosts()[0]
  expect(host.props).toMatchObject({ open: true, anchorTag: 42 })
  if (android) {
    expect(host.props.style).toMatchObject({ width: 390 })
    const body = host.findAll(
      (node) => typeof node.type === 'string' && node.props.collapsable === false
    )[0]
    expect(body.props.style).toMatchObject({ alignSelf: 'flex-start', maxWidth: 390 })
  }
})

test('native popovers inset their content inside rounded corners and allow full-bleed artwork', async () => {
  const scene = (fullBleed: boolean) => (
    <Popover native defaultOpen anchorID="source">
      <Popover.Content testID="body" {...(fullBleed && { padding: 0 })}>
        <View testID="details" />
      </Popover.Content>
    </Popover>
  )
  const app = await mount(scene(false))
  for (const inset of [android ? 24 : 20, 0]) {
    if (!inset) await app.update(scene(true))
    const style = Object.assign({}, ...[app.byId('body')[0].props.style].flat(Infinity))
    expect(style).toMatchObject({
      paddingTop: inset,
      paddingBottom: inset,
      paddingLeft: inset,
      paddingRight: inset,
    })
  }
})

test('native dialogs use platform titles and resolve iOS percentage heights against the sheet', async () => {
  const scene = (height: '50%' | '75%' | 156, custom = false) => (
    <Dialog native defaultOpen>
      <Dialog.Content height={height} testID="panel">
        <Dialog.Title
          testID="title"
          {...(custom && { fontSize: 21, color: '#123456' as const })}
        >
          Details
        </Dialog.Title>
      </Dialog.Content>
    </Dialog>
  )
  const app = await mount(scene('50%'))
  const style = (id: string) =>
    Object.assign({}, ...[app.byId(id)[0].props.style].flat(Infinity))
  expect(style('title')).toMatchObject({
    fontSize: android ? 24 : 17,
    lineHeight: android ? 32 : 22,
    fontWeight: 400,
    ...(!android && {
      fontFamily: 'System',
      textAlign: 'center',
      color: { semantic: ['labelColor'] },
    }),
  })
  for (const value of [50, 75] as const) {
    if (value === 75) await app.update(scene('75%'))
    if (android)
      expect(style('panel')).toMatchObject({
        height: `${value}%`,
        paddingTop: 24,
        paddingLeft: 24,
      })
    else {
      expect(app.hosts()[0].props.snapPoints).toEqual([{ type: 'percent', value }])
      expect(style('panel').height).toBeUndefined()
    }
  }
  await app.update(scene(156, true))
  expect(style('title')).toMatchObject({ fontSize: 21, color: '#123456' })
  expect(style('panel').height).toBe(156)
  if (!android) expect(app.hosts()[0].props.snapPoints).toEqual([{ type: 'fit' }])
})

test.each([{ modal: false }, { disableRemoveScroll: true }])(
  'a native dialog with %o keeps the page interactive on the registered host',
  async (policy) => {
    const app = await mount(dialog({ native: true, open: true, ...policy }))
    const host = app.hosts()[0]
    expect(host.props.allowBackgroundInteraction).toBe(true)
    expect(host.props[android ? 'dismissOnTouchOutside' : 'dismissOnOverlayPress']).toBe(
      false
    )
    expect(app.byId('drawn-overlay')).toHaveLength(0)
    expect(app.byId('panel')[0].props.accessibilityViewIsModal).toBe(false)
    await app.update(dialog({ native: true, open: true }))
    expect(app.hosts()).toEqual([host])
    expect(host.props.allowBackgroundInteraction).toBe(false)
    expect(host.props[android ? 'dismissOnTouchOutside' : 'dismissOnOverlayPress']).toBe(
      true
    )
    expect(app.byId('panel')[0].props.accessibilityViewIsModal).toBe(true)
  }
)

test('mobile presentations warn for unsupported content props and accept stock frames', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  onTestFinished(() => {
    warn.mockRestore()
  })
  const app = await mount(
    <StyledDialog native defaultOpen>
      <StyledDialog.Content>
        <View padding={8} />
      </StyledDialog.Content>
    </StyledDialog>
  )
  await app.update(
    <StyledPopover native defaultOpen anchorID="source">
      <StyledPopover.Content padding={8}>
        <View />
      </StyledPopover.Content>
    </StyledPopover>
  )
  expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('native presentation'))
  await app.update(
    <Dialog native defaultOpen>
      <Dialog.Content bordered onEscapeKeyDown={vi.fn()} onOpenAutoFocus={vi.fn()}>
        <View />
      </Dialog.Content>
    </Dialog>
  )
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(/Dialog\.Content.*onOpenAutoFocus.*onEscapeKeyDown.*bordered/)
  )
  await app.update(
    <Popover native defaultOpen anchorID="source">
      <Popover.Content onCloseAutoFocus={false} onInteractOutside={vi.fn()}>
        <View />
      </Popover.Content>
    </Popover>
  )
  expect(warn).toHaveBeenCalledWith(
    expect.stringMatching(/Popover\.Content.*onCloseAutoFocus.*onInteractOutside/)
  )
  expect(app.hosts()).toHaveLength(1)
})

test.each(['Dialog', 'Popover'])(
  '%s uses one bounded system window from a 160 px card',
  async (name) => {
    const app = await mount(
      name === 'Dialog' ? (
        dialog({ native: ['mobile'], defaultOpen: true })
      ) : (
        <Popover native defaultOpen anchorID="source" disableDismissable>
          <Popover.Content testID="panel">
            <View testID="editor" />
          </Popover.Content>
        </Popover>
      )
    )
    expect(app.hosts()).toHaveLength(1)
    const window = () => app.hosts()[0]
    expect(window().props.open).toBe(true)
    if (android) {
      expect(window().props.anchorID).toBe(name === 'Popover' ? 'source' : undefined)
      expect(window().props.cancelable).toBe(name === 'Dialog')
      expect(window().props.dismissOnTouchOutside).toBe(name === 'Dialog')
    } else {
      expect(window().props.kind).toBe(name === 'Dialog' ? 'sheet' : 'popover')
      expect(window().props.prefersFormSheet).toBe(name === 'Dialog')
      expect(window().props.dismissOnOverlayPress).toBe(name === 'Dialog')
      if (name === 'Dialog') expect(window().props.snapPoints).toEqual([{ type: 'fit' }])
    }
    expect(app.byId('editor')).toHaveLength(1)
    expect(app.byId('drawn-overlay')).toHaveLength(0)
    expect(events.back).not.toHaveBeenCalled()
    let frame = window().parent!
    while (typeof frame.type !== 'string') frame = frame.parent!
    const frameStyle = Object.assign({}, ...[frame.props.style].flat(Infinity))
    expect(frameStyle).toMatchObject({ position: 'absolute', overflow: 'hidden' })
    expect(frameStyle.width).toBeLessThanOrEqual(160)
    for (const width of [160, 126]) {
      await act(async () => {
        window().props.onViewport({ nativeEvent: { width, height: 132 } })
      })
      const body = window().findAll(
        (node) => typeof node.type === 'string' && node.props.collapsable === false
      )[0]
      expect(body.props.style.width).toBe(width)
      expect(window().props.style.width).toBe(width)
      if (android) expect(body.props.style.maxHeight).toBeUndefined()
    }
  }
)

test('a controlled dismissal can be declined without losing the editor or returning focus', async () => {
  const change = vi.fn()
  const props = { native: true, open: true, onOpenChange: change }
  const app = await mount(dialog(props))
  const original = app.byId('editor')[0]
  await act(async () => {
    requestClose(app.hosts()[0])
  })
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
  expect(app.hosts()[0].props).toMatchObject({ open: true, revision: 1 })
  expect(app.byId('editor')[0]).toBe(original)
  expect(events.focus).not.toHaveBeenCalled()
  await app.update(dialog({ ...props, open: false }))
  expect(app.byId('editor')[0]).toBe(original)
  expect(events.focus).not.toHaveBeenCalled()
  await act(async () => {
    const window = app.hosts()[0]
    if (android) window.props.onDismiss()
    else window.props.onRemoved({ nativeEvent: { interactive: false } })
  })
  expect(app.hosts()).toHaveLength(0)
  expect(events.focus).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
})

test('system Dialog runs the latest close focus handler once after dismissal and honors cancellation', async () => {
  const allow = vi.fn()
  const cancel = vi.fn((event: { cancel(): void }) => event.cancel())
  const scene = (open: boolean, onCloseAutoFocus = allow) => (
    <Dialog native open={open}>
      <Dialog.Trigger testID="launcher" />
      <Dialog.Portal>
        <Dialog.Content onCloseAutoFocus={onCloseAutoFocus} testID="panel">
          <Dialog.Title>Edit trip</Dialog.Title>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  const app = await mount(scene(true))
  await app.update(scene(true, cancel))
  expect(app.byId('panel')[0].props.onCloseAutoFocus).toBeUndefined()
  // UIKit would otherwise post its own VoiceOver notification before cancellation.
  if (!android) expect(app.hosts()[0].props.managesCloseFocus).toBe(true)
  await act(async () => requestClose(app.hosts()[0]))
  // A rejected system request leaves this opening active.
  expect(cancel).not.toHaveBeenCalled()
  await app.update(scene(false, cancel))
  expect(cancel).not.toHaveBeenCalled()
  async function finish() {
    await act(async () => {
      const window = app.hosts()[0]
      if (android) window.props.onDismiss()
      else window.props.onRemoved({ nativeEvent: { interactive: false } })
    })
  }
  await finish()
  expect(cancel).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ reason: 'focus-out' })
  )
  expect(allow).not.toHaveBeenCalled()
  expect(events.focus).not.toHaveBeenCalled()
  await app.update(scene(true))
  await app.update(scene(false))
  await finish()
  expect(allow).toHaveBeenCalledOnce()
  expect(events.focus).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
})

test('native content keeps the accessible title and its trigger relationship', async () => {
  const app = await mount(
    <Dialog native defaultOpen>
      <Dialog.Trigger testID="launcher" />
      <Dialog.Content testID="panel">
        <Dialog.Title testID="heading">Edit trip</Dialog.Title>
      </Dialog.Content>
    </Dialog>
  )
  const panel = app.byId('panel')[0].props
  const trigger = app.byId('launcher')[0]
  const title = app.byId('heading')[0].props
  expect(panel.role).toBe('dialog')
  expect(panel.accessibilityViewIsModal).toBe(true)
  expect(title.nativeID ?? title.id).toBeTruthy()
  expect(panel.nativeID ?? panel.id).toBeTruthy()
  expect([panel.accessibilityLabelledBy ?? panel['aria-labelledby']].flat()).toEqual([
    title.nativeID ?? title.id,
  ])
  expect(
    trigger.props.accessibilityState?.expanded ?? trigger.props['aria-expanded']
  ).toBe(true)
  // The native view maps expanded state, while the trigger frame owns aria-controls.
  let frame: ReactTestInstance | null = trigger
  while (frame && !frame.props['aria-controls']) frame = frame.parent
  expect(frame?.props['aria-controls']).toBe(panel.nativeID ?? panel.id)
})

test('a nested native dialog dismisses independently while its parent remains locked', async () => {
  const outer = vi.fn()
  const inner = vi.fn()
  const app = await mount(
    <Dialog native defaultOpen cancelable={false} onOpenChange={outer}>
      <Dialog.Content>
        <View testID="parent" />
        {dialog({ native: true, defaultOpen: true, onOpenChange: inner })}
      </Dialog.Content>
    </Dialog>
  )
  expect(app.hosts()).toHaveLength(2)
  const parent = app.hosts()[0]
  expect(parent.props).toMatchObject(
    android
      ? { cancelable: false, dismissOnTouchOutside: false }
      : { dismissible: false, dismissOnOverlayPress: false }
  )
  await act(async () => {
    requestClose(app.hosts()[1])
  })
  expect(inner).toHaveBeenCalledExactlyOnceWith(false)
  expect(outer).not.toHaveBeenCalled()
  expect(app.hosts()).toHaveLength(1)
  expect(app.hosts()[0]).toBe(parent)
  expect(app.byId('parent')).toHaveLength(1)
  expect(app.byId('editor')).toHaveLength(0)
  expect(events.focus).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
})

test('a nested open cancelled before the first viewport releases its presence exactly once', async () => {
  const changed = vi.fn()
  const completed = vi.fn()
  const scene = (open: boolean) => (
    <Dialog native defaultOpen>
      <Dialog.Content>
        {dialog({
          native: true,
          open,
          onOpenChange: changed,
          onAnimationComplete: completed,
        })}
      </Dialog.Content>
    </Dialog>
  )
  const app = await mount(scene(true))
  const [parent, child] = app.hosts()
  expect(child.props.open).toBe(true)
  await app.update(scene(false))
  expect(child.props.open).toBe(false)
  expect(completed).not.toHaveBeenCalled()
  expect(events.focus).not.toHaveBeenCalled()
  await act(async () => {
    if (android) child.props.onDismiss()
    else child.props.onRemoved({ nativeEvent: { interactive: false } })
  })
  await app.update(scene(false))
  expect(app.hosts()).toHaveLength(1)
  expect(app.hosts()[0]).toBe(parent)
  expect(app.byId('editor')).toHaveLength(0)
  expect(changed).not.toHaveBeenCalled()
  expect(completed).toHaveBeenCalledExactlyOnceWith({ open: false })
  expect(events.focus).toHaveBeenCalledExactlyOnceWith(launcher, 'focus')
})

test('the dialog surface follows local themes and preserves authored frame styles', async () => {
  const scene = (theme?: 'light' | 'dark') => (
    <Theme name="dark">
      <StyledDialog native defaultOpen>
        <StyledDialog.Content
          theme={theme}
          testID="frame"
          width={124}
          padding={12}
          gap={6}
          backgroundColor="#123456"
          style={{ minHeight: 36 }}
        >
          <View />
        </StyledDialog.Content>
      </StyledDialog>
    </Theme>
  )
  const app = await mount(scene())
  for (const scheme of ['dark', 'light', 'dark'] as const) {
    expect(app.hosts()[0].props).toMatchObject(
      android ? { dark: scheme === 'dark' } : { appearance: scheme }
    )
    const frame = app.byId('frame')[0]
    const style = Object.assign({}, ...[frame.props.style].flat(Infinity))
    expect(style).toMatchObject({
      width: 124,
      minHeight: 36,
      gap: 6,
      paddingTop: 12,
      paddingBottom: 12,
      paddingLeft: 12,
      paddingRight: 12,
      backgroundColor: '#123456',
    })
    await app.update(scene(scheme === 'dark' ? 'light' : 'dark'))
  }
})

test('dialog portals target their own window, including named hosts and nested dialogs', async () => {
  const app = await mount(
    <>
      <Portal>
        <View testID="app-overlay" />
      </Portal>
      <Dialog native defaultOpen>
        <Dialog.Content>
          <Portal accessibilityViewIsModal>
            <View testID="outer-overlay" />
          </Portal>
          <PortalHost name="custom" />
          <PortalItem hostName="custom">
            <View testID="named-overlay" />
          </PortalItem>
          <Dialog native defaultOpen>
            <Dialog.Content>
              <PortalItem hostName="root">
                <View testID="inner-overlay" />
              </PortalItem>
            </Dialog.Content>
          </Dialog>
        </Dialog.Content>
      </Dialog>
    </>
  )
  const [outer, inner] = app.hosts()
  expect(app.byId('app-overlay')).toHaveLength(1)
  expect(outer.findAllByProps({ testID: 'app-overlay' })).toHaveLength(0)
  for (const id of ['outer-overlay', 'named-overlay']) {
    expect(app.byId(id)).toHaveLength(1)
    expect(outer.findAllByProps({ testID: id })).toContain(app.byId(id)[0])
    expect(inner.findAllByProps({ testID: id })).toHaveLength(0)
  }
  expect(app.byId('inner-overlay')).toHaveLength(1)
  expect(inner.findAllByProps({ testID: 'inner-overlay' })).toContain(
    app.byId('inner-overlay')[0]
  )
})

test('teleport uses distinct root names for the presenter and each modal window', async () => {
  const previous = getPortal().state
  installTestPortal({
    Portal: 'TeleportItem',
    PortalHost: 'TeleportHost',
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  onTestFinished(() => {
    getPortal().set(previous)
    vi.unstubAllGlobals()
  })
  const app = await mount(
    <Dialog native defaultOpen>
      <Dialog.Content>
        <Portal>
          <View />
        </Portal>
        <Dialog native defaultOpen>
          <Dialog.Content>
            <PortalItem hostName="root">
              <View />
            </PortalItem>
          </Dialog.Content>
        </Dialog>
      </Dialog.Content>
    </Dialog>
  )
  const [outer, inner] = app.hosts()
  const hostNames = outer
    .findAllByType('TeleportHost' as never)
    .map((node) => node.props.name)
  expect(new Set(['root', ...hostNames]).size).toBe(3)
  const child = inner.findByType('TeleportHost' as never).props.name
  expect(inner.findByType('TeleportItem' as never).props.hostName).toBe(child)
  const [parentItem, childItem] = outer.findAllByType('TeleportItem' as never)
  expect(parentItem.props.hostName).toBe(hostNames.find((name) => name !== child))
  expect(childItem.props.hostName).toBe(child)
})

test.each(['Dialog', 'Popover'])(
  '%s content survives an initial one-pixel viewport',
  async (name) => {
    const app = await mount(
      name === 'Dialog' ? (
        <Dialog native open>
          <Dialog.Content>
            <Dialog.Title testID="details">Details</Dialog.Title>
          </Dialog.Content>
        </Dialog>
      ) : (
        <Popover native open anchorID="source">
          <Popover.Content>
            <View testID="details" height={42} />
          </Popover.Content>
        </Popover>
      )
    )
    const window = app.hosts()[0]
    await act(async () => {
      window.props.onViewport({ nativeEvent: { width: 342, height: 1.14 } })
    })
    expect(app.byId('details')).toHaveLength(1)
    if (android) {
      // An uncapped Yoga child drives Material's own scroll window. Feeding a
      // transient viewport height back into the body would keep it at 1dp.
      expect(window.props.style.height).toBeUndefined()
      const body = window.findAll(
        (node) => typeof node.type === 'string' && node.props.collapsable === false
      )[0]
      expect(body.props.style).toEqual({ width: 342 })
      expect(
        window.findAll((node) => node.props.keyboardShouldPersistTaps === 'handled')
      ).toHaveLength(0)
    } else if (name === 'Dialog') {
      const [scroll] = window.findAll(
        (node) => node.props.keyboardShouldPersistTaps === 'handled'
      )
      expect(scroll.props.contentContainerStyle.padding).toBeGreaterThanOrEqual(16)
    }
  }
)

test.each(['top-start', 'bottom', 'left-end', 'right'] as const)(
  'the requested %s placement reaches the native anchor host',
  async (placement) => {
    const app = await mount(
      <Popover native defaultOpen anchorID="opener" placement={placement}>
        <Popover.Content>
          <View />
        </Popover.Content>
      </Popover>
    )
    expect(app.hosts()[0].props.placement).toBe(placement.split('-')[0])
  }
)

test('a native dialog accepts late editors without changing its window owner', async () => {
  const scene = (editing: boolean) => (
    <Dialog native open>
      <Dialog.Content>{editing && <Input testID="late-editor" />}</Dialog.Content>
    </Dialog>
  )
  const app = await mount(scene(false))
  const owner = app.hosts()[0]
  await app.update(scene(true))
  expect(app.hosts()[0]).toBe(owner)
  expect(app.byId('late-editor')).toHaveLength(1)
  if (android) expect(owner.props.acceptsInput).toBe(true)
  else expect(owner.props.fitHeight).toBeUndefined()
})

test('a reused dialog reports appearance once per open and never on layout', async () => {
  const complete = vi.fn()
  const scene = (open: boolean) =>
    dialog({
      native: true,
      open,
      keepChildrenMounted: true,
      onAnimationComplete: complete,
    })
  const app = await mount(scene(true))
  const host = app.hosts()[0]
  const layout = { nativeEvent: { width: 342, height: 120 } }
  await act(async () => host.props.onViewport(layout))
  expect(complete).not.toHaveBeenCalled()
  await act(async () => {
    host.props.onAppear()
    host.props.onViewport({ nativeEvent: { width: 342, height: 144 } })
    host.props.onAppear()
  })
  expect(complete).toHaveBeenCalledExactlyOnceWith({ open: true })
  await app.update(scene(false))
  await act(async () => {
    host.props.onAppear()
    if (android) host.props.onDismiss()
    else host.props.onRemoved({ nativeEvent: { interactive: false } })
  })
  await app.update(scene(true))
  expect(app.hosts()[0]).toBe(host)
  await act(async () => host.props.onAppear())
  expect(complete.mock.calls).toEqual([
    [{ open: true }],
    [{ open: false }],
    [{ open: true }],
  ])
})

test('dialog content receives native transitions including cancellation and retains its style conditions', async () => {
  const transition = vi.fn()
  const scene = (open: boolean) => (
    <Dialog native open={open}>
      <Dialog.Content
        testID="motion"
        opacity="1 enter:0.15 exit:0.3"
        transition="200ms"
        onTransition={transition}
      >
        <View />
      </Dialog.Content>
    </Dialog>
  )
  const defaults = getDefaultThestralUIConfig('native')
  const motion = createThestralUI({
    ...defaults,
    animations: {
      ...defaults.animations,
      isStub: false,
      useAnimations: () => null,
      usePresence,
      ResetPresence,
    },
  })
  const app = await mount(scene(true), motion)
  const host = app.hosts()[0]
  const send = (phase: 'start' | 'end', cause: 'enter' | 'exit', finished?: boolean) =>
    act(async () =>
      host.props.onTransition({ nativeEvent: { phase, cause, finished, target: 42 } })
    )
  const opacity = () =>
    Object.assign({}, ...[app.byId('motion')[0].props.style].flat(Infinity)).opacity
  // An interactive exit begins before the controlled owner closes. A cancelled
  // swipe restores the same visible body without another open notification.
  await send('start', 'enter')
  await send('end', 'enter', true)
  await send('start', 'exit')
  expect(opacity()).toBe(0.3)
  await send('end', 'exit', false)
  expect(opacity()).not.toBe(0.3)
  await app.update(scene(false))
  expect(opacity()).toBe(0.3)
  await send('start', 'exit')
  await send('end', 'exit', true)
  await act(async () => {
    if (android) host.props.onDismiss()
    else host.props.onRemoved({ nativeEvent: { interactive: false } })
  })
  expect(transition.mock.calls.map(([event]) => event)).toEqual([
    { phase: 'start', cause: 'enter' },
    { phase: 'end', cause: 'enter', finished: true },
    { phase: 'start', cause: 'exit' },
    { phase: 'end', cause: 'exit', finished: false },
    { phase: 'start', cause: 'exit' },
    { phase: 'end', cause: 'exit', finished: true },
  ])
  expect(app.hosts()).toHaveLength(0)
})
