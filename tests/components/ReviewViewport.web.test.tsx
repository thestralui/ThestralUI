import { cleanup, render } from '@testing-library/react'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { FloatingOverrideContext } from '../../packages/thestralui/src/setup/positioning/index'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test.each([{ open: true }, { defaultOpen: true }])(
  'a programmatic context menu follows the trigger on a scrolled page %j',
  (props) => {
    const setReference = vi.fn()
    const floating = {
      refs: { reference: { current: null }, setReference },
      middlewareData: {},
      update() {},
    }
    const view = render(
      <ThestralUIProvider config={config}>
        <FloatingOverrideContext.Provider value={() => floating as never}>
          <ContextMenu {...props}>
            <ContextMenu.Trigger testID="trigger">Actions</ContextMenu.Trigger>
          </ContextMenu>
        </FloatingOverrideContext.Provider>
      </ThestralUIProvider>
    )
    const trigger = view.getByTestId('trigger')
    const anchor = setReference.mock.lastCall![0]
    for (const top of [180, 35]) {
      const bounds = new DOMRect(75, top, 100, 40)
      trigger.getBoundingClientRect = () => bounds
      expect(anchor.getBoundingClientRect()).toMatchObject({
        left: 75,
        top,
        width: 100,
        height: 40,
      })
    }
  }
)

test.each([
  ['dialog', Dialog],
  ['alertdialog', AlertDialog],
] as const)('a tall drawn %s scrolls inside the viewport', (role, Root) => {
  const view = render(
    <ThestralUIProvider config={config}>
      <Root defaultOpen>
        <Root.Portal>
          <Root.Content aria-label="Details">
            <div style={{ height: 1500 }} />
            <button type="button">Done</button>
          </Root.Content>
        </Root.Portal>
      </Root>
    </ThestralUIProvider>
  )
  const card = view.getByRole(role)
  expect(card.contains(view.getByRole('button', { name: 'Done' }))).toBe(true)
  const style = getComputedStyle(card)
  expect(style.maxHeight).toBe('100dvh')
  expect(style.overflowY).toBe('auto')
})

test.each([
  ['menu', Menu],
  ['context menu', ContextMenu],
] as const)(
  'an open modal %s isolates its portal and releases the page on close',
  (_name, Root) => {
    const scene = (open: boolean, modal = true) => (
      <ThestralUIProvider config={config}>
        <button type="button" data-testid="background">
          Outside
        </button>
        <Root open={open} modal={modal}>
          <Root.Trigger>Actions</Root.Trigger>
          <Root.Portal>
            <Root.Content>
              <Root.Item key="save" testID="save">
                Save
              </Root.Item>
            </Root.Content>
          </Root.Portal>
        </Root>
      </ThestralUIProvider>
    )
    const view = render(scene(true))
    const outside = view.getByTestId('background')
    expect(view.getByTestId('save').closest('[inert]')).toBeNull()
    expect(outside.closest('[inert]')).not.toBeNull()
    view.rerender(scene(false))
    expect(outside.closest('[inert]')).toBeNull()
    view.rerender(scene(true, false))
    expect(outside.closest('[inert]')).toBeNull()
  }
)
