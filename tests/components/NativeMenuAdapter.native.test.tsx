import './configure'
import { createNativeMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from 'thestralui/native'
import type { ReactNode } from 'react'
import React from 'react'
import { View } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, onTestFinished, test, vi } from 'vitest'
import { collectNativeFailures } from './nativeControlDiagnostics'

type MenuViewProps = {
  actions: Array<{
    id: string
    title: string
    state?: 'on' | 'off'
    subactions?: Array<{ id: string; title: string }>
  }>
  title?: string
  shouldOpenOnLongPress?: boolean
  onPressAction?: (event: { nativeEvent: { event: string } }) => void
  children?: ReactNode
}

describe('native menu adapters', () => {
  test('an unregistered native menu fails fast and a linked menu mounts its native trigger', async () => {
    const { Menu } = createNativeMenu('Menu')
    const menu = () => (
      <Menu>
        <Menu.Trigger>
          <View testID="late-menu-trigger" />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="rename">
            <Menu.ItemTitle>Rename</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu>
    )
    let renderer: TestRenderer.ReactTestRenderer
    await expect(
      act(async () => {
        renderer = TestRenderer.create(menu())
      })
    ).rejects.toThrow(/Missing native module NativeMenuAdapter/)
    function MenuView({ children }: { children?: ReactNode }) {
      return <>{children}</>
    }
    const failures = await collectNativeFailures()
    let existing!: TestRenderer.ReactTestRenderer
    vi.stubEnv('NODE_ENV', 'production')
    try {
      await act(async () => {
        existing = TestRenderer.create(menu())
      })
      expect(failures.join(' ')).toContain('Missing native module NativeMenuAdapter')
      expect(existing.toJSON()).toBeNull()
      const mounted = existing.root.findByType(Menu)
      registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
      await act(async () => existing.update(menu()))
      expect(existing.root.findByType(Menu)).toBe(mounted)
      expect(existing.root.findAllByType(MenuView)).toHaveLength(1)
      expect(existing.root.findByType(View).props.testID).toBe('late-menu-trigger')
    } finally {
      vi.unstubAllEnvs()
      await act(async () => existing?.unmount())
    }
    await act(async () => {
      renderer = TestRenderer.create(menu())
    })
    expect(renderer!.root.findByType(View).props.testID).toBe('late-menu-trigger')
    await act(async () => renderer!.unmount())
  })

  test('maps ThestralUI menu primitives to Expo UI actions', async () => {
    const onOpen = vi.fn()
    const onSelect = vi.fn()
    const onCheckedChange = vi.fn()

    const MenuView = vi.fn(({ children }: MenuViewProps) => <>{children}</>)

    function Trigger() {
      return null
    }

    registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
    const { Menu: ContextMenu } = createNativeMenu('ContextMenu')

    await act(async () => {
      TestRenderer.create(
        <ContextMenu onOpenChange={onOpen}>
          <ContextMenu.Trigger>
            <Trigger />
          </ContextMenu.Trigger>
          <ContextMenu.Content>
            <ContextMenu.Label>Project actions</ContextMenu.Label>
            <ContextMenu.Item key="rename" onSelect={onSelect}>
              <ContextMenu.ItemTitle>Rename</ContextMenu.ItemTitle>
            </ContextMenu.Item>
            <ContextMenu.CheckboxItem
              key="favorite"
              checked
              onCheckedChange={onCheckedChange}
            >
              <ContextMenu.ItemTitle>Favorite</ContextMenu.ItemTitle>
            </ContextMenu.CheckboxItem>
            <ContextMenu.Sub key="move">
              <ContextMenu.SubTrigger key="move-trigger">
                <ContextMenu.ItemTitle>Move</ContextMenu.ItemTitle>
              </ContextMenu.SubTrigger>
              <ContextMenu.SubContent>
                <ContextMenu.Item key="archive">
                  <ContextMenu.ItemTitle>Archive</ContextMenu.ItemTitle>
                </ContextMenu.Item>
              </ContextMenu.SubContent>
            </ContextMenu.Sub>
          </ContextMenu.Content>
        </ContextMenu>
      )
    })

    expect(MenuView).toHaveBeenCalled()
    const [props] = MenuView.mock.lastCall!
    expect(props.title).toBe('Project actions')
    expect(props.shouldOpenOnLongPress).toBe(true)
    expect(props.actions).toEqual([
      { id: 'rename', title: 'Rename', image: undefined, attributes: undefined },
      {
        id: 'favorite',
        title: 'Favorite',
        image: undefined,
        state: 'on',
        attributes: undefined,
      },
      {
        id: 'move',
        title: 'Move',
        image: undefined,
        attributes: undefined,
        subactions: [
          { id: 'archive', title: 'Archive', image: undefined, attributes: undefined },
        ],
      },
    ])

    props.onPressAction?.({ nativeEvent: { event: 'rename' } })
    props.onPressAction?.({ nativeEvent: { event: 'favorite' } })
    expect(onSelect).toHaveBeenCalledOnce()
    expect(onCheckedChange).toHaveBeenCalledWith(false)
  })
})

test.each(['press', 'longPress'] as const)(
  'native %s menus mount the configured host without a second drawn panel',
  async (mode) => {
    const { Menu } = await import('@thestralui/ui/components/overlays/menu/index')
    const { ContextMenu } =
      await import('@thestralui/ui/components/overlays/menu/context-menu')
    const Root = mode === 'press' ? Menu : ContextMenu
    const error = vi.spyOn(console, 'error')
    onTestFinished(() => {
      error.mockRestore()
    })
    const select = vi.fn()
    const MenuView = vi.fn(({ children }: MenuViewProps) => <>{children}</>)
    registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <Root native>
          <Root.Trigger>
            <View testID="open-menu" />
          </Root.Trigger>
          <Root.Portal forceMount zIndex={902}>
            <Root.Content>
              <Root.Item key="archive" onSelect={select}>
                <Root.ItemTitle>Archive</Root.ItemTitle>
              </Root.Item>
            </Root.Content>
          </Root.Portal>
        </Root>
      )
    })
    try {
      expect(error.mock.calls.flat().join(' ')).not.toContain('React.Fragment')
      expect(tree.root.findAllByType(MenuView)).toHaveLength(1)
      const props = MenuView.mock.lastCall![0]
      expect(!!props.shouldOpenOnLongPress).toBe(mode === 'longPress')
      expect(props.actions).toEqual([
        expect.objectContaining({ id: 'archive', title: 'Archive' }),
      ])
      expect(tree.root.findAllByType(View).map((node) => node.props.testID)).toEqual([
        'open-menu',
      ])
      props.onPressAction?.({ nativeEvent: { event: 'archive' } })
      expect(select).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree.unmount())
    }
  }
)
