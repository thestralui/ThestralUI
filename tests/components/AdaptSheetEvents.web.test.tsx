import { Adapt } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Popover } from '@thestralui/popover'
import { Sheet } from '@thestralui/sheet'
import { render, fireEvent } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig())
const target = (
  <Adapt when>
    <Sheet modal>
      <Sheet.Container>
        <Adapt.Contents />
      </Sheet.Container>
      <Sheet.Overlay testID="outside" />
    </Sheet>
  </Adapt>
)
test.each(['dialog', 'popover'])(
  'an adapted %s can intercept autofocus and cancel dismissal',
  (kind) => {
    const onOpenChange = vi.fn()
    const onEscapeKeyDown = vi.fn((event: { cancel: () => void }) => event.cancel())
    const onPointerDownOutside = vi.fn((event: { cancel: () => void }) => event.cancel())
    const onOpenAutoFocus = vi.fn((event: { cancel: () => void }) => event.cancel())
    const events = { onEscapeKeyDown, onPointerDownOutside, onOpenAutoFocus }
    const scene =
      kind === 'dialog' ? (
        <Dialog open onOpenChange={onOpenChange}>
          {target}
          <Dialog.Content {...events}>
            <input />
          </Dialog.Content>
        </Dialog>
      ) : (
        <Popover open onOpenChange={onOpenChange}>
          {target}
          <Popover.Content {...events}>
            <input />
          </Popover.Content>
        </Popover>
      )
    const page = render(<ThestralUIProvider config={config}>{scene}</ThestralUIProvider>)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onEscapeKeyDown).toHaveBeenCalledOnce()
    fireEvent.click(page.getByTestId('outside'))
    expect(onPointerDownOutside).toHaveBeenCalledOnce()
    expect(onOpenAutoFocus).toHaveBeenCalledOnce()
    expect(onOpenChange).not.toHaveBeenCalled()
  }
)
