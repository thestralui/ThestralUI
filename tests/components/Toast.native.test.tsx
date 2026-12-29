import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { MessageProvider, ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { getPortal } from '@thestralui/native'
import { PortalProvider } from '@thestralui/portal'
import { Toast, toast, useToasts } from '@thestralui/toast'
import * as React from 'react'
import type { ReactNode } from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { afterEach, describe, expect, test, vi } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

let rendered: TestRenderer.ReactTestRenderer | null = null

afterEach(async () => {
  toast.dismiss()
  getPortal().set({ enabled: false, type: null })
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

function hasText(tree: TestRenderer.ReactTestRenderer, text: string) {
  return (
    tree.root.findAll((node) => {
      const children = node.props.children
      return Array.isArray(children) ? children.includes(text) : children === text
    }).length > 0
  )
}

class ErrorBoundary extends React.Component<
  { children: ReactNode; onError: (error: Error) => void },
  { error: Error | null }
> {
  state = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    this.props.onError(error)
  }

  render() {
    return this.state.error ? null : this.props.children
  }
}

describe('Toast native context', () => {
  test('places notices above the current screen inset as tab chrome changes', async () => {
    const tree = await renderNative(
      <Toast position="bottom-center">
        <Toast.Viewport testID="credit" portalToRoot={false} offset={12} />
      </Toast>
    )
    const observer = tree.root.find((node) => typeof node.props.onInset === 'function')
    for (const bottom of [96, 54, 0]) {
      await act(async () => observer.props.onInset(bottom))
      const host = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'credit'
      )
      expect(Object.assign({}, ...[host.props.style].flat(Infinity))).toMatchObject({
        bottom,
        marginBottom: 12,
      })
    }
  })

  test('gives the native viewport room for absolute toast items', async () => {
    const tree = await renderNative(
      <Toast>
        <Toast.Viewport testID="viewport" portalToRoot={false}>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    )
    const host = tree.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'viewport'
    )
    const style = Object.assign({}, ...[host.props.style].flat(Infinity))
    expect(style).toMatchObject({ top: 0, bottom: 0 })
  })

  test('keeps the close label from a scoped catalog through the native portal fallback', async () => {
    const tree = await renderNative(
      <MessageProvider messages={{ 'toast.close': 'Fermer' }}>
        <Toast>
          <Toast.Viewport>
            <Toast.Close />
          </Toast.Viewport>
        </Toast>
      </MessageProvider>
    )
    await act(async () => {
      toast('Test')
    })
    expect(tree.root.findAllByProps({ 'aria-label': 'Fermer' }).length).toBeGreaterThan(0)
  })

  test('unmount before expiry cancels the duration callback for a visible toast', async () => {
    vi.useFakeTimers()
    const onAutoClose = vi.fn()
    const tree = await renderNative(
      <Toast duration={900}>
        <Toast.Viewport>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    )
    await act(async () => {
      toast('Expires first', { duration: 100, onAutoClose })
      toast('In flight', { onAutoClose })
    })
    expect(hasText(tree, 'In flight')).toBe(true)
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    expect(onAutoClose).toHaveBeenCalledOnce()
    await act(async () => tree.unmount())
    rendered = null
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(onAutoClose).toHaveBeenCalledOnce()
  })

  test('keeps toast context through the native portal fallback', async () => {
    const tree = await renderNative(
      <Toast duration={Number.POSITIVE_INFINITY}>
        <Toast.Viewport>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
    )

    await act(async () => {
      toast('Native portal toast')
    })

    expect(hasText(tree, 'Native portal toast')).toBe(true)
  })

  test('throws a setup error when useToasts is outside Toast', async () => {
    const caught: { error?: Error } = {}
    let missingRoot: TestRenderer.ReactTestRenderer | null = null

    function MissingRoot() {
      useToasts()
      return null
    }

    await act(async () => {
      missingRoot = TestRenderer.create(
        <ErrorBoundary onError={(error) => (caught.error = error)}>
          <MissingRoot />
        </ErrorBoundary>
      )
    })

    expect(caught.error?.message).toBe('`useToasts` must be used within `Toast`')

    await act(async () => {
      missingRoot?.unmount()
    })
  })
})
