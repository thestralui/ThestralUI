import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { getPortal } from 'thestralui/native'
import { Portal, PortalProvider } from 'thestralui/unstyled'
import * as React from 'react'
import { Modal } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, describe, expect, test } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

// react-native stores zIndex in a 32-bit int, so anything past this wraps —
// Number.MAX_SAFE_INTEGER lands on -1 and hides the portal behind the app
const MAX_INT32 = 2147483647

let rendered: TestRenderer.ReactTestRenderer | null = null

afterEach(async () => {
  getPortal().set({ enabled: false, type: null })
  await act(async () => {
    rendered?.unmount()
  })
  rendered = null
})

async function renderNative(element: React.ReactElement) {
  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        <PortalProvider shouldAddRootHost>{element}</PortalProvider>
      </ThestralUIProvider>
    )
  })
  return rendered!
}

function zIndicesOf(tree: TestRenderer.ReactTestRenderer) {
  return tree.root
    .findAll(() => true)
    .flatMap((node) => {
      const style = node.props?.style
      const styles = Array.isArray(style) ? style : [style]
      return styles
        .map((s) => s?.zIndex)
        .filter((z): z is number => typeof z === 'number')
    })
}

test('iOS modal portal content stays in the root host without a Modal window', async () => {
  const tree = await renderNative(
    <Portal accessibilityViewIsModal>
      <View testID="in-root" />
    </Portal>
  )
  expect(tree.root.findAllByProps({ testID: 'in-root' }).length).toBeGreaterThan(0)
  expect(tree.root.findAllByType(Modal)).toHaveLength(0)
})

describe('native Portal zIndex', () => {
  test('clamps an out-of-range zIndex instead of letting it wrap negative', async () => {
    const tree = await renderNative(
      <Portal zIndex={Number.MAX_SAFE_INTEGER}>
        <View testID="portal-child" />
      </Portal>
    )

    const zIndices = zIndicesOf(tree)
    expect(zIndices.length).toBeGreaterThan(0)
    for (const zIndex of zIndices) {
      expect(zIndex).toBeLessThanOrEqual(MAX_INT32)
      expect(zIndex).toBeGreaterThan(0)
    }
    expect(zIndices).toContain(MAX_INT32)
  })

  test('leaves an in-range zIndex untouched', async () => {
    const tree = await renderNative(
      <Portal zIndex={1234}>
        <View testID="portal-child" />
      </Portal>
    )

    expect(zIndicesOf(tree)).toContain(1234)
  })
})

test('moves native fallback content when a mounted portal changes name, host, or pass-through', async () => {
  const { PortalHost, PortalItem } = await import('thestralui/unstyled')
  const show = (name: string, host: string, passThrough = false) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost={false}>
        {['a', 'b'].map((key) => (
          <PortalHost
            key={key}
            name={key}
            render={(children) => <View testID={key}>{children}</View>}
          />
        ))}
        <PortalItem name={name} hostName={host} passThrough={passThrough}>
          <View testID="hours" />
        </PortalItem>
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered = TestRenderer.create(show('first', 'a'))
  })
  const withinHost = (name: string) =>
    rendered!.root
      .findAllByProps({ testID: name })
      .at(-1)!
      .findAllByProps({ testID: 'hours' }).length > 0
  expect(withinHost('a')).toBe(true)
  await act(async () => rendered!.update(show('second', 'b')))
  expect(withinHost('a')).toBe(false)
  expect(withinHost('b')).toBe(true)
  await act(async () => rendered!.update(show('second', 'b', true)))
  expect(withinHost('b')).toBe(false)
  expect(rendered!.root.findAllByProps({ testID: 'hours' }).length).toBeGreaterThan(0)
  await act(async () => rendered!.update(show('second', 'b')))
  expect(withinHost('b')).toBe(true)
})

test('reconnects an external portal when its native host Activity returns', async () => {
  const { PortalHost, PortalItem } = await import('thestralui/unstyled')
  let active = 0
  function Content() {
    React.useLayoutEffect(() => {
      active++
      return () => {
        active--
      }
    }, [])
    return <View testID="hours" />
  }
  const item = (
    <PortalItem hostName="venue">
      <Content />
    </PortalItem>
  )
  const show = (visible: boolean) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost={false}>
        <React.Activity mode={visible ? 'visible' : 'hidden'}>
          <PortalHost name="venue" />
        </React.Activity>
        {item}
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered = TestRenderer.create(show(true))
  })
  const scene = rendered!
  for (let i = 0; i < 50; i++) {
    expect(active).toBe(1)
    await act(async () => scene.update(show(false)))
    expect(active).toBe(0)
    await act(async () => scene.update(show(true)))
    expect(active).toBe(1)
  }
  await act(async () => rendered!.update(<></>))
  expect(active).toBe(0)
})

test('ignores deferred fallback publications from a disconnected item', async () => {
  const { PortalHost, PortalItem } = await import('thestralui/unstyled')
  const pending: Array<() => void> = []
  const hold = (publish: () => void) => {
    pending.push(publish)
  }
  const scene = (item: boolean, visible: boolean) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost={false}>
        <PortalHost name="venue" />
        {item && (
          <React.Activity mode={visible ? 'visible' : 'hidden'}>
            <PortalItem
              name="hours"
              hostName="venue"
              handleOnMount={hold}
              handleOnUpdate={hold}
            >
              <View testID="published-hours" />
            </PortalItem>
          </React.Activity>
        )}
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered = TestRenderer.create(scene(true, true))
  })
  const view = rendered!
  expect(pending).toHaveLength(2)
  const old = pending.splice(0)
  await act(async () => view.update(scene(true, false)))
  await act(async () => old.forEach((publish) => publish()))
  expect(view.root.findAllByProps({ testID: 'published-hours' })).toHaveLength(0)
  await act(async () => view.update(scene(true, true)))
  expect(pending).toHaveLength(2)
  await act(async () => old.forEach((publish) => publish()))
  expect(view.root.findAllByProps({ testID: 'published-hours' })).toHaveLength(0)
  const current = pending.splice(0)
  await act(async () => current[0]())
  expect(view.root.findAllByProps({ testID: 'published-hours' }).length).toBeGreaterThan(
    0
  )
  await act(async () => view.update(scene(false, false)))
  await act(async () => current[1]())
  expect(view.root.findAllByProps({ testID: 'published-hours' })).toHaveLength(0)
})

test('a deferred removal cannot delete a replacement in the same native host', async () => {
  const { PortalHost, PortalItem } = await import('thestralui/unstyled')
  const removals: Array<() => void> = []
  const scene = (key: string) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <PortalProvider shouldAddRootHost={false}>
        <PortalHost name="venue" />
        <PortalItem
          key={key}
          name="detail"
          hostName="venue"
          handleOnUnmount={(remove) => removals.push(remove)}
        >
          <View testID={key} />
        </PortalItem>
      </PortalProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    rendered = TestRenderer.create(scene('old-hours'))
  })
  const view = rendered!
  await act(async () => view.update(scene('new-hours')))
  const count = () => view.root.findAllByProps({ testID: 'new-hours' }).length
  expect(count()).toBeGreaterThan(0)
  expect(removals).toHaveLength(1)
  await act(async () => removals[0]())
  expect(count()).toBeGreaterThan(0)
})

test('clamps the native portal z-index at the lower signed boundary', async () => {
  const tree = await renderNative(
    <Portal zIndex={Number.MIN_SAFE_INTEGER}>
      <View />
    </Portal>
  )
  expect(zIndicesOf(tree)).toContain(-2147483648)
})

test('a linked pass-through change moves one native child without replacing the registration', async () => {
  const { getNativeCapabilities } = await import('thestralui/styling')
  const { PortalHost, PortalItem } = await import('thestralui/unstyled')
  const capabilities = getNativeCapabilities()
  const module =
    capabilities.modules[
      capabilities.platform === 'ios' ? 'ThestralPresentation' : 'ThestralMaterial'
    ]
  const previous = module.portalRelay
  module.portalRelay = true
  let mounted = 0
  let registrations = 0
  function Editor({ testID }: { testID?: string }) {
    React.useEffect(() => {
      mounted++
    }, [])
    return <View testID={testID} />
  }
  const show = (passThrough: boolean) => (
    <ThestralUIProvider config={conf}>
      <PortalProvider shouldAddRootHost={false}>
        <PortalHost name="editor" forwardProps={{ testID: 'forwarded' }} />
        <PortalItem
          hostName="editor"
          passThrough={passThrough}
          handleOnMount={(publish) => {
            registrations++
            publish()
          }}
        >
          <Editor />
        </PortalItem>
      </PortalProvider>
    </ThestralUIProvider>
  )
  try {
    await act(async () => {
      rendered = TestRenderer.create(show(false))
    })
    const source = () =>
      rendered!.root.find(
        (node) =>
          typeof node.type === 'string' &&
          node.type.includes('PortalRelayView') &&
          !node.props.destination
      )
    const initial = source()
    expect(initial.findByType(Editor).props.testID).toBe('forwarded')
    const update = (inline: boolean) => act(async () => rendered!.update(show(inline)))
    for (const inline of [true, false]) {
      await update(inline)
      expect(mounted).toBe(1)
      expect(source()).toBe(initial)
      expect(source().props.passThrough).toBe(inline)
      expect(initial.findByType(Editor).props.testID).toBe(
        inline ? undefined : 'forwarded'
      )
    }
    expect(mounted).toBe(1)
    expect(registrations).toBe(1)
  } finally {
    module.portalRelay = previous
  }
})

test('a linked portal only inherits its surrounding button while inline', async () => {
  const { getNativeCapabilities } = await import('thestralui/styling')
  const { ButtonNestingContext } =
    await import('@thestralui/ui/components/layout/stack/index')
  const { PortalItem } = await import('thestralui/unstyled')
  const capabilities = getNativeCapabilities()
  const module =
    capabilities.modules[
      capabilities.platform === 'ios' ? 'ThestralPresentation' : 'ThestralMaterial'
    ]
  const previous = module.portalRelay
  module.portalRelay = true
  function Reading() {
    return <View accessibilityLabel={String(React.useContext(ButtonNestingContext))} />
  }
  const scene = (inline: boolean) => (
    <ThestralUIProvider config={conf}>
      <PortalProvider>
        <ButtonNestingContext.Provider value={true}>
          <PortalItem passThrough={inline}>
            <Reading />
          </PortalItem>
        </ButtonNestingContext.Provider>
      </PortalProvider>
    </ThestralUIProvider>
  )
  try {
    await act(async () => {
      rendered = TestRenderer.create(scene(false))
    })
    const mounted = rendered!
    const reading = mounted.root.findByType(Reading)
    for (const inline of [false, true, false]) {
      await act(async () => mounted.update(scene(inline)))
      expect(mounted.root.findByType(Reading)).toBe(reading)
      const host = reading.find((node) => typeof node.type === 'string')
      expect(host.props.accessibilityLabel).toBe(String(inline))
    }
  } finally {
    module.portalRelay = previous
  }
})
