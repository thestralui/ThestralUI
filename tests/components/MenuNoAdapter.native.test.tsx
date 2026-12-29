import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { PortalProvider } from 'thestralui/unstyled'
import React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test, vi } from 'vitest'

vi.hoisted(() => vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios'))

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function hasTestID(json: any, testID: string): boolean {
  if (!json) return false
  if (Array.isArray(json)) return json.some((j) => hasTestID(j, testID))
  if (json.props?.testID === testID) return true
  return hasTestID(json.children, testID)
}

describe('native menu without a registered adapter', () => {
  test.each([
    ['Menu', Menu],
    ['ContextMenu', ContextMenu],
  ] as const)(
    '%s with native requested fails before any same-style trigger or panel mounts',
    async (_, Root) => {
      const paint = vi.fn(() => null)
      const Child = paint
      await expect(
        act(async () => {
          TestRenderer.create(
            <ThestralUIProvider config={config}>
              <Root native>
                <Root.Trigger>
                  <Child />
                </Root.Trigger>
              </Root>
            </ThestralUIProvider>
          )
        })
      ).rejects.toThrow(/Missing native module NativeMenuAdapter/)
      expect(paint).not.toHaveBeenCalled()
    }
  )
  test('pressing a mounted trigger opens the same-style menu without a DOM host', async () => {
    const onOpenChange = vi.fn()
    let renderer: TestRenderer.ReactTestRenderer
    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Menu native={false} onOpenChange={onOpenChange}>
            <Menu.Trigger testID="closed-trigger" />
          </Menu>
        </ThestralUIProvider>,
        { createNodeMock: () => ({}) }
      )
    })
    try {
      const trigger = renderer!.root.findAll(
        (node) => node.props.testID === 'closed-trigger' && node.props.onPress
      )[0]
      vi.stubGlobal('HTMLElement', undefined)
      await act(async () => trigger.props.onPress({ preventDefault() {} }))
      expect(onOpenChange).toHaveBeenCalledWith(true)
    } finally {
      vi.unstubAllGlobals()
      await act(async () => renderer!.unmount())
    }
  })

  test.each([
    ['Menu', Menu],
    ['ContextMenu', ContextMenu],
  ] as const)(
    '%s renders scoped content through the explicit same-style portal',
    async (_, Root) => {
      let renderer: TestRenderer.ReactTestRenderer
      await act(async () => {
        renderer = TestRenderer.create(
          <ThestralUIProvider config={config} defaultTheme="light">
            <PortalProvider shouldAddRootHost>
              <Root native={false} open scope="actions">
                <Root.Portal scope="actions">
                  <Root.Content scope="actions">
                    <View testID="portaled-child" />
                  </Root.Content>
                </Root.Portal>
              </Root>
            </PortalProvider>
          </ThestralUIProvider>
        )
      })
      try {
        expect(hasTestID(renderer!.toJSON(), 'portaled-child')).toBe(true)
      } finally {
        await act(async () => renderer!.unmount())
      }
    }
  )

  test('renders authored content when same-style is explicitly selected', async () => {
    let renderer: TestRenderer.ReactTestRenderer

    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Menu native={false} open>
            <Menu.Trigger>
              <View testID="menu-trigger" />
            </Menu.Trigger>
            <Menu.Content>
              <Menu.Item key="one" textValue="One">
                <Menu.ItemTitle>One</Menu.ItemTitle>
              </Menu.Item>
              <View testID="menu-content-child" />
            </Menu.Content>
          </Menu>
        </ThestralUIProvider>
      )
    })

    const json = renderer!.toJSON()
    expect(hasTestID(json, 'menu-trigger')).toBe(true)
    expect(hasTestID(json, 'menu-content-child')).toBe(true)
  })
})
