import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { toast, Toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  toast.dismiss()
  vi.useRealTimers()
})

test.each(['pointer', 'keyboard'])(
  'releasing a drag respects the origin of %s focus',
  (origin) => {
    vi.useFakeTimers()
    const onAutoClose = vi.fn()
    const page = render(
      <ThestralUIProvider config={config}>
        <Toast duration={1000} reducedMotion>
          <Toast.Viewport portalToRoot={false}>
            <Toast.List />
          </Toast.Viewport>
        </Toast>
      </ThestralUIProvider>
    )
    act(() => {
      toast('Notice', { onAutoClose })
    })
    const card = page.getByRole('status')
    const viewport = page.getByRole('region')
    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms)
      })
    advance(400)
    if (origin === 'keyboard') act(() => card.focus())
    fireEvent.pointerDown(viewport, { pointerId: 1 })
    if (origin === 'pointer') act(() => card.focus())
    advance(1000)
    expect(onAutoClose).not.toHaveBeenCalled()
    fireEvent.pointerUp(viewport, { pointerId: 1 })
    if (origin === 'keyboard') {
      advance(1000)
      expect(onAutoClose).not.toHaveBeenCalled()
      act(() => card.blur())
    }
    advance(599)
    expect(onAutoClose).not.toHaveBeenCalled()
    advance(1)
    expect(onAutoClose).toHaveBeenCalledOnce()
  }
)

test('a caller key handler can observe Escape without disabling dismissal', () => {
  const onKeyDown = vi.fn()
  const onDismiss = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast duration={Infinity} reducedMotion>
        <Toast.List
          renderItem={({ toast: note, index }) => (
            <Toast.Item toast={note} index={index} onKeyDown={onKeyDown}>
              Notice
            </Toast.Item>
          )}
        />
      </Toast>
    </ThestralUIProvider>
  )
  act(() => {
    toast('Notice', { onDismiss })
  })
  fireEvent.keyDown(page.getByRole('status'), { key: 'Escape' })
  expect(onKeyDown).toHaveBeenCalledOnce()
  expect(onDismiss).toHaveBeenCalledOnce()
})

test('overflow cards and their controls are inert until exposed', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast visibleToasts={1} duration={Infinity} reducedMotion>
        <Toast.List />
      </Toast>
    </ThestralUIProvider>
  )
  act(() => {
    toast('Back', { action: { label: 'Retry' } })
    toast('Front')
  })
  expect(page.getByText('Retry').closest('[inert]')).not.toBeNull()
  expect(page.queryByRole('button', { name: 'Retry' })).toBeNull()
  expect(page.getByText('Front').closest('[inert]')).toBeNull()
})
