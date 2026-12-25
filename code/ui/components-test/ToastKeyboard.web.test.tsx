import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { toast, Toast } from '@thestralui/toast'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(() => {
  cleanup()
  toast.dismiss()
})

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
