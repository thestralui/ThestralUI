import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import {
  createThestralUI,
  type ThestralUIElement,
  ThestralUIProvider,
} from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { DirectionProvider } from 'thestralui/hooks'
import { cleanup, render } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('menubars inherit direction and allow an explicit override', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <DirectionProvider dir="rtl">
        <Menu.TriggerGroup />
        <Menu.TriggerGroup dir="ltr" />
      </DirectionProvider>
    </ThestralUIProvider>
  )
  expect(view.getAllByRole('menubar').map((bar) => bar.dir)).toEqual(['rtl', 'ltr'])
})

test('menu metadata is consumed before the trigger, label, submenu and image reach HTML', () => {
  const error = vi.spyOn(console, 'error')
  const view = render(
    <ThestralUIProvider config={config}>
      <Menu>
        <Menu.Trigger action="press" testID="menu-trigger">
          Open
        </Menu.Trigger>
      </Menu>
      <ContextMenu open>
        <ContextMenu.Trigger action="longPress" testID="context-trigger">
          More
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Label textValue="Label" testID="label">
            Actions
          </ContextMenu.Label>
          <ContextMenu.Item textValue="Details">
            <ContextMenu.ItemTitle>Details</ContextMenu.ItemTitle>
            <ContextMenu.ItemImage
              testID="image"
              source={{ uri: '/test.png' }}
              internal_analyticTag="preview"
              resizeMultiplier={2}
            />
          </ContextMenu.Item>
          <ContextMenu.Sub>
            <ContextMenu.SubTrigger key="sub" destructive={false} testID="sub">
              <ContextMenu.ItemTitle>More</ContextMenu.ItemTitle>
            </ContextMenu.SubTrigger>
            <ContextMenu.SubContent />
          </ContextMenu.Sub>
        </ContextMenu.Content>
      </ContextMenu>
    </ThestralUIProvider>
  )
  for (const [id, prop] of [
    ['menu-trigger', 'action'],
    ['context-trigger', 'action'],
    ['label', 'textValue'],
    ['sub', 'destructive'],
    ['image', 'internal_analyticTag'],
    ['image', 'resizeMultiplier'],
  ]) {
    expect(view.getByTestId(id).hasAttribute(prop), prop).toBe(false)
  }
  expect(error.mock.calls.flat().join(' ')).not.toMatch(
    /action prop|destructive|internal_analyticTag|resizeMultiplier|textValue/
  )
})

test('context menu states follow the disabled and open props on the trigger', () => {
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <ContextMenu open={open}>
        <ContextMenu.Trigger testID="state" disabled={!open}>
          More
        </ContextMenu.Trigger>
      </ContextMenu>
    </ThestralUIProvider>
  )
  const page = render(scene(false))
  expect(page.getByTestId('state').getAttribute('role')).toBe('group')
  const states = () =>
    ['aria-disabled', 'aria-haspopup', 'aria-expanded'].map((key) =>
      page.getByTestId('state').getAttribute(key)
    )
  expect(states()).toEqual(['true', 'menu', 'false'])
  page.rerender(scene(true))
  expect(states()).toEqual([null, 'menu', 'true'])
})

test('a context trigger keeps the role of an explicit or slotted control', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <ContextMenu>
        <ContextMenu.Trigger role="button" testID="explicit">
          Details
        </ContextMenu.Trigger>
      </ContextMenu>
      <ContextMenu>
        <ContextMenu.Trigger asChild>
          <button type="button">Actions</button>
        </ContextMenu.Trigger>
      </ContextMenu>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('explicit').getAttribute('role')).toBe('button')
  expect(page.getByRole('button', { name: 'Actions' }).tagName).toBe('BUTTON')
})

test('a drawn context menu follows the actual trigger ID and honors an explicit content label', () => {
  const scene = (id: string, label?: string) => (
    <ThestralUIProvider config={config}>
      <ContextMenu open>
        <ContextMenu.Trigger id={id}>
          More <span>secondary</span>
        </ContextMenu.Trigger>
        <ContextMenu.Content aria-label={label}>
          <ContextMenu.Item>Edit</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>
    </ThestralUIProvider>
  )
  const page = render(scene('actual'))
  expect(page.getByRole('menu').getAttribute('aria-labelledby')).toBe('actual')
  page.rerender(scene('updated'))
  expect(page.getByRole('menu').getAttribute('aria-labelledby')).toBe('updated')
  page.rerender(scene('updated', 'Options'))
  expect(
    page.getByRole('menu', { name: 'Options' }).hasAttribute('aria-labelledby')
  ).toBe(false)
})

test('context trigger and checked indicator keep their inline hosts and refs across renders', () => {
  const trigger = createRef<ThestralUIElement>()
  const indicator = createRef<ThestralUIElement>()
  const scene = (caption: string) => (
    <ThestralUIProvider config={config}>
      <ContextMenu open>
        <ContextMenu.Trigger ref={trigger} testID="trigger">
          {caption}
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.CheckboxItem checked>
            <ContextMenu.ItemIndicator ref={indicator} testID="indicator">
              Selected
            </ContextMenu.ItemIndicator>
            Grid
          </ContextMenu.CheckboxItem>
        </ContextMenu.Content>
      </ContextMenu>
    </ThestralUIProvider>
  )
  const page = render(scene('View'))
  const firstTrigger = page.getByTestId('trigger')
  const firstIndicator = page.getByTestId('indicator')
  expect(firstTrigger.tagName).toBe('SPAN')
  expect(firstIndicator.tagName).toBe('SPAN')
  expect(firstIndicator.getAttribute('data-state')).toBe('checked')
  page.rerender(scene('Change view'))
  expect(trigger.current).toBe(firstTrigger)
  expect(indicator.current).toBe(firstIndicator)
  expect(firstTrigger.textContent).toBe('Change view')
  page.unmount()
  expect(trigger.current).toBeNull()
  expect(indicator.current).toBeNull()
})
