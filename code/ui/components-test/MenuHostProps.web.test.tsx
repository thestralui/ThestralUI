import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ContextMenu } from '@thestralui/context-menu'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Menu } from '@thestralui/menu'
import { DirectionProvider } from '@thestralui/use-direction'
import { cleanup, render } from '@testing-library/react'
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
