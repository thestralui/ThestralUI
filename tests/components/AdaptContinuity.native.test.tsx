import { installTestPortal } from './nativePortalFixture'
import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  useAdaptTarget,
  type AdaptTarget,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  MessageProvider,
  ThestralUIProvider,
  useMessages,
  View,
} from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { getPortal } from 'thestralui/native'
import {
  createContext,
  createRef,
  useContext,
  useEffect,
  useImperativeHandle,
  type ReactNode,
} from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('native teleport moves the same mounted editor within its source provider', async () => {
  const Local = createContext('outer')
  const mount = vi.fn()
  function Editor() {
    useEffect(() => {
      mount()
    }, [])
    return <>{useContext(Local)}</>
  }
  const scene = (when: boolean) => (
    <AdaptParent scope="edit" open>
      <Adapt when={when}>
        <Adapt.Contents />
      </Adapt>
      <Local value="local">
        <AdaptPortalContents>
          <Editor />
        </AdaptPortalContents>
      </Local>
    </AdaptParent>
  )
  const previous = getPortal().state
  installTestPortal({
    Portal: ({ children }: { children: ReactNode }) => children,
    PortalHost: () => null,
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    await act(async () => tree.update(scene(true)))
    expect(mount).toHaveBeenCalledOnce()
    expect(tree.toJSON()).toBe('local')
  } finally {
    await act(async () => tree?.unmount())
    getPortal().set(previous)
    vi.unstubAllGlobals()
  }
})

test('the linked fallback keeps context and the editor owner across two in-flow targets', async () => {
  const { getNativeCapabilities } = await import('thestralui/styling')
  const capabilities = getNativeCapabilities()
  const module =
    capabilities.modules[
      capabilities.platform === 'ios' ? 'ThestralPresentation' : 'ThestralMaterial'
    ]
  const previous = module.portalRelay
  module.portalRelay = true
  const Local = createContext('outside')
  const mount = vi.fn()
  function Editor() {
    useEffect(() => {
      mount()
    }, [])
    return <>{useContext(Local) + '/' + useMessages()['sheet.close']}</>
  }
  const current = createRef<AdaptTarget>()
  function Target() {
    const target = useAdaptTarget()!
    useImperativeHandle(current, () => target, [target])
    return <Adapt.Contents />
  }
  const scene = (target: string) => (
    <AdaptParent scope="native-form" open>
      <Adapt when={target === 'one'}>
        <Target />
      </Adapt>
      <Adapt when={target === 'two'}>
        <Target />
      </Adapt>
      <Local value="inside">
        <MessageProvider messages={{ 'sheet.close': 'Cerrar' }}>
          <AdaptPortalContents>
            <Editor />
          </AdaptPortalContents>
        </MessageProvider>
      </Local>
    </AdaptParent>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(''))
    })
    const relay = () =>
      tree.root.findAll(
        (node) => typeof node.type === 'string' && node.type.includes('PortalRelayView')
      )
    const source = relay().find((node) => !node.props.destination)!
    const initiallyInline = source?.props.passThrough
    const update = (target: string) => act(async () => tree.update(scene(target)))
    const finish = () =>
      act(async () =>
        current.current!.handoff.onTransition({ phase: 'end', cause: 'close' })
      )
    for (const target of ['one', 'two', '']) {
      await update(target)
      if (!target) await finish()
      const editor = tree.root.findByType(Editor)
      expect(editor.children).toEqual(['inside/Cerrar'])
      expect(relay().find((node) => !node.props.destination)).toBe(source)
      expect(source.props.passThrough).toBe(!target)
      expect(source.findByType(Editor)).toBe(editor)
      if (target) {
        const destination = relay().find((node) => node.props.destination)!
        expect(destination.props.portalName).toBe(source.props.portalName)
        await act(async () => {
          destination.props.onLayout({
            nativeEvent: { layout: { width: 329, height: 0 } },
          })
          source.props.onLayout({ nativeEvent: { layout: { width: 329, height: 137 } } })
        })
        expect(source.props.style.width).toBe(329)
        expect(destination.props.style.height).toBe(137)
      }
    }
    expect(initiallyInline).toBe(true)
    expect(mount).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    module.portalRelay = previous
  }
})

test('a drawn popover measures its editor inline when there is no adaptation target', async () => {
  const previous = getPortal().state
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
          <Popover open placement="bottom">
            <Popover.Content testID="panel" padding={16}>
              <View testID="editor" height={132} />
            </Popover.Content>
          </Popover>
        </ThestralUIProvider>
      )
    })
    const panel = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'panel'
    )
    expect(panel.findByProps({ testID: 'editor' })).toBeTruthy()
    // Teleport takes a named source out of Yoga flow. Only the outer portal
    // should move, so the panel can measure its children for keyboard avoidance.
    expect(
      panel.findAll(
        (node) => String(node.type) === 'TeleportItem' && !!node.props.hostName
      )
    ).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
    getPortal().set(previous)
    vi.unstubAllGlobals()
  }
})
