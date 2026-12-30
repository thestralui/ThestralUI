import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Paragraph } from '@thestralui/ui/components/typography/text/index'
import * as React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

let rendered: TestRenderer.ReactTestRenderer | null = null

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(async () => {
  await act(async () => {
    rendered?.unmount()
  })
  rendered = null
  vi.useRealTimers()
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

// the full-screen wrapper Portal.native renders around every portal item
function portalWrappers(tree: TestRenderer.ReactTestRenderer) {
  return tree.root.findAll((node) => {
    if (typeof node.type !== 'string') return false
    const style = Object.assign({}, ...[node.props.style].flat(Infinity))
    return (
      style.pointerEvents === 'box-none' &&
      style.position === 'absolute' &&
      style.top === 0 &&
      style.bottom === 0 &&
      style.left === 0 &&
      style.right === 0
    )
  })
}

function hasText(tree: TestRenderer.ReactTestRenderer, text: string) {
  return (
    tree.root.findAll(
      (node) => typeof node.type === 'string' && node.children.includes(text)
    ).length > 0
  )
}

function ClosedSheet() {
  return (
    <Sheet modal open={false} unmountChildrenWhenHidden>
      <Sheet.Overlay />
      <Sheet.Container>
        <Paragraph>never shown</Paragraph>
      </Sheet.Container>
    </Sheet>
  )
}

function ToggledSheet() {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <View testID="open" onPress={() => setOpen(true)} />
      <Sheet modal open={open} onOpenChange={setOpen} unmountChildrenWhenHidden>
        <Sheet.Overlay />
        <Sheet.Container>
          <Paragraph>sheet content</Paragraph>
          <View testID="close" onPress={() => setOpen(false)} />
        </Sheet.Container>
      </Sheet>
    </>
  )
}

test('inline sheet content leaves accessibility traversal while it stays mounted for layout', async () => {
  function Fixture() {
    const [open, setOpen] = React.useState(false)
    return (
      <>
        <View testID="show" onPress={() => setOpen(true)} />
        <Sheet open={open} onOpenChange={setOpen} disableHideWhenClosed>
          <Sheet.Container>
            <Paragraph testID="entry">Hours</Paragraph>
          </Sheet.Container>
        </Sheet>
      </>
    )
  }
  const tree = await renderNative(<Fixture />)
  const hiddenAncestor = () => {
    let node = tree.root.findByProps({ testID: 'entry' }).parent
    while (node) {
      if (
        typeof node.type === 'string' &&
        node.props.accessibilityElementsHidden &&
        node.props.importantForAccessibility === 'no-hide-descendants'
      )
        return true
      node = node.parent
    }
    return false
  }
  expect(hiddenAncestor()).toBe(true)
  await act(async () => tree.root.findByProps({ testID: 'show' }).props.onPress())
  expect(hiddenAncestor()).toBe(false)
})

describe('native modal Sheet with unmountChildrenWhenHidden', () => {
  test('keeps initial measurement content mounted before first opening', async () => {
    const tree = await renderNative(
      <>
        <ClosedSheet />
        <ClosedSheet />
        <ClosedSheet />
      </>
    )

    expect(portalWrappers(tree)).toHaveLength(3)
    expect(portalWrappers(tree).every((node) => node.children.length > 0)).toBe(true)
  })

  test('only the open modal is exposed, including during initial measurement and exit', async () => {
    const tree = await renderNative(<ToggledSheet />)
    const host = () => portalWrappers(tree)[0].props
    const hidden = {
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    }
    expect(host()).toMatchObject(hidden)
    await act(async () => tree.root.findByProps({ testID: 'open' }).props.onPress())
    expect(host().accessibilityViewIsModal).toBe(true)
    expect(host().accessibilityElementsHidden).not.toBe(true)
    expect(host().importantForAccessibility).not.toBe('no-hide-descendants')
    await act(async () => tree.root.findByProps({ testID: 'close' }).props.onPress())
    expect(host()).toMatchObject(hidden)
    expect(host().accessibilityViewIsModal).not.toBe(true)
  })

  test('leaves no portal wrapper behind after opening and closing', async () => {
    const tree = await renderNative(<ToggledSheet />)

    await act(async () => tree.root.findByProps({ testID: 'open' }).props.onPress())
    await act(async () => {
      for (const node of tree.root.findAll(
        (node) => typeof node.props.onLayout === 'function'
      )) {
        node.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 300 } },
        })
      }
    })
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(hasText(tree, 'sheet content')).toBe(true)
    expect(portalWrappers(tree)).toHaveLength(1)

    await act(async () => tree.root.findByProps({ testID: 'close' }).props.onPress())
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(hasText(tree, 'sheet content')).toBe(false)
    expect(portalWrappers(tree)).toHaveLength(0)
  })
})
