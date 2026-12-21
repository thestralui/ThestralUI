import { createNativeMenu } from '@thestralui/create-menu'
import { createExpoUIMenuAdapter, registerNativeMenuAdapter } from '@thestralui/native'
import type { ReactNode } from 'react'
import React from 'react'
import { View } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test, vi } from 'vitest'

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
  test('a mounted menu picks up an adapter registered after its first render', async () => {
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
    await act(async () => {
      renderer = TestRenderer.create(menu())
    })
    expect(renderer!.toJSON()).toBeNull()
    function MenuView({ children }: { children?: ReactNode }) {
      return <>{children}</>
    }
    registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
    await act(async () => renderer!.update(menu()))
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
