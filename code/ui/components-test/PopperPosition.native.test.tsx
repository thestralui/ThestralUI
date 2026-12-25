import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import {
  Popper,
  PopperAnchor,
  PopperContent,
  PopperProviderFast,
  PopperProviderSlow,
} from '@thestralui/popper'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

test('native positioning enables the animation driver when measurement succeeds at zero', async () => {
  const initial = getDefaultThestralUIConfig('native')
  const useAnimations = vi.fn(() => null)
  const config = createThestralUI({
    ...initial,
    animations: { ...initial.animations, isStub: false, useAnimations },
  })
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  let scene!: ReactTestRenderer
  try {
    await act(async () => {
      scene = create(
        <ThestralUIProvider config={config}>
          <PopperProviderFast open hasFloating refs={refs as never} x={0} y={100}>
            <PopperContent animatePosition transition="140ms" />
          </PopperProviderFast>
        </ThestralUIProvider>
      )
    })
    expect(useAnimations).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ animatePresence: false, transition: '140ms' }),
      })
    )
  } finally {
    await act(async () => scene?.unmount())
  }
})

import { FloatingOverrideContext, type Middleware } from '@thestralui/floating'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'

test('pressing a scoped native anchor selects it instead of the last mounted trigger', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const reference = { current: null as null | { id: string } }
  const refs = {
    reference,
    setReference(node: typeof reference.current) {
      reference.current = node
    },
  }
  const onPress = vi.fn()
  let scene!: ReactTestRenderer
  try {
    await act(async () => {
      scene = create(
        <ThestralUIProvider config={config}>
          <PopperProviderSlow scope="multi" refs={refs as never} update={() => {}}>
            {['first', 'second'].map((id) => (
              <PopperAnchor key={id} scope="multi" testID={id} onPress={onPress} />
            ))}
          </PopperProviderSlow>
        </ThestralUIProvider>,
        {
          createNodeMock: (element) => ({
            id: (element.props as { testID: string }).testID,
          }),
        }
      )
    })
    for (const id of ['second', 'first']) {
      const host = scene.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
      await act(async () => {
        host.props.onResponderGrant(pressEvent())
        host.props.onResponderRelease(pressEvent())
      })
      expect(reference.current?.id).toBe(id)
    }
    expect(onPress).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => scene?.unmount())
  }
})

test('native content waits for the current anchor measurement on switch and reopen', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const elements = { reference: {}, floating: {} }
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  const floating = {
    x: 33,
    y: 80,
    middlewareData: { checkFloating: { hasFloating: true } } as Record<string, unknown>,
    elements,
    refs,
    update: vi.fn(),
  }
  let middleware!: Middleware[]
  const show = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <FloatingOverrideContext.Provider
        value={(options) => {
          middleware = options?.middleware as Middleware[]
          return floating as never
        }}
      >
        <Popper open={open}>
          <PopperContent testID="floating" />
        </Popper>
      </FloatingOverrideContext.Provider>
    </ThestralUIProvider>
  )
  let scene!: ReactTestRenderer
  const opacity = () => {
    const host = scene.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'floating'
    )
    let frame = host.parent
    while (frame && typeof frame.type !== 'string') frame = frame.parent
    return Object.assign({}, ...[frame!.props.style].flat(Infinity)).opacity
  }
  const measure = async () => {
    const marker = middleware.find((item) => item.name === 'measurement')!
    floating.middlewareData.measurement = (await marker.fn({ elements } as never)).data
    await act(async () => scene.update(show(true)))
    expect(opacity()).toBe(1)
  }
  try {
    await act(async () => {
      scene = create(show(true))
    })
    expect(opacity()).toBe(0)
    await measure()
    elements.reference = {}
    await act(async () => scene.update(show(true)))
    expect(opacity()).toBe(0)
    await measure()
    await act(async () => scene.update(show(false)))
    await act(async () => scene.update(show(true)))
    expect(opacity()).toBe(0)
    await measure()
  } finally {
    await act(async () => scene?.unmount())
  }
})

test('a stable virtual ref follows point replacements without acquiring the real host', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const virtual = { current: { x: 25 } }
  const setReference = vi.fn()
  const refs = { setReference }
  const update = vi.fn()
  const scene = () => (
    <ThestralUIProvider config={config}>
      <PopperProviderSlow refs={refs as never} update={update}>
        <PopperAnchor virtualRef={virtual} />
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(), { createNodeMock: () => ({ host: true }) })
    })
    expect(setReference).toHaveBeenLastCalledWith(virtual.current)
    virtual.current = { x: 90 }
    await act(async () => tree.update(scene()))
    expect(setReference).toHaveBeenLastCalledWith(virtual.current)
    expect(setReference).not.toHaveBeenCalledWith({ host: true })
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('position context exposes live coordinates and handles a resized content frame', async () => {
  const { PopperPositionContext } = await import('@thestralui/popper')
  const observed = vi.fn()
  function ObservePosition() {
    const position = PopperPositionContext.useStyledContext()
    useLayoutEffect(() => {
      observed(position.x, position.y)
    }, [position.x, position.y])
    return null
  }
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const update = vi.fn()
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <PopperProviderFast
            open
            hasFloating
            refs={refs as never}
            update={update}
            x={22}
            y={40}
          >
            <ObservePosition />
            <PopperContent testID="dynamic" />
          </PopperProviderFast>
        </ThestralUIProvider>
      )
    })
    const panel = tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'dynamic'
    )
    let frame = panel.parent
    while (frame && typeof frame.type !== 'string') frame = frame.parent
    update.mockClear()
    for (const height of [30, 60, 60]) {
      await act(async () =>
        frame!.props.onLayout({ nativeEvent: { layout: { width: 120, height } } })
      )
    }
    expect(update).toHaveBeenCalledTimes(2)
    expect(observed).toHaveBeenLastCalledWith(22, 40)
    const separate = PopperPositionContext({ x: 8 })
    expect(separate.props).toEqual({ x: 8 })
    expect(separate.context).not.toBe(PopperPositionContext.context)
  } finally {
    await act(async () => tree?.unmount())
  }
})
