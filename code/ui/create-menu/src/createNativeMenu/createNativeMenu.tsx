import { withStaticProperties } from '@thestralui/web'
import type React from 'react'
import type { FC } from 'react'
import type {
  ContextMenuPreviewProps,
  NativeContextMenuAuxiliaryProps,
  NativeMenuArrowProps,
  NativeMenuCheckboxItemProps,
  NativeMenuContentProps,
  NativeMenuGroupProps,
  NativeMenuItemIconProps,
  NativeMenuItemImageProps,
  NativeMenuItemIndicatorProps,
  NativeMenuItemProps,
  NativeMenuItemSubtitleProps,
  NativeMenuItemTitleProps,
  NativeMenuLabelProps,
  NativeMenuProps,
  NativeMenuSeparatorProps,
  NativeMenuSubContentProps,
  NativeMenuSubProps,
  NativeMenuSubTriggerProps,
  MenuTriggerProps,
} from './createNativeMenuTypes'

import type { NativeMenuComponents } from './nativeMenuComponents'
export type { NativeMenuComponents } from './nativeMenuComponents'

// web never renders these stubs, but withNativeMenu requires their component shape
const emptyStub = (() => null) as FC<any>

function createWebStubs(): NativeMenuComponents {
  return {
    Menu: withStaticProperties(emptyStub as FC<NativeMenuProps>, {
      Trigger: emptyStub as FC<MenuTriggerProps>,
      Content: emptyStub as FC<NativeMenuContentProps>,
      Item: emptyStub as FC<NativeMenuItemProps>,
      ItemTitle: emptyStub as FC<NativeMenuItemTitleProps>,
      ItemSubtitle: emptyStub as FC<NativeMenuItemSubtitleProps>,
      SubTrigger: emptyStub as FC<NativeMenuSubTriggerProps>,
      Group: emptyStub as FC<NativeMenuGroupProps>,
      ItemIcon: emptyStub as FC<NativeMenuItemIconProps>,
      Separator: emptyStub as FC<NativeMenuSeparatorProps>,
      CheckboxItem: emptyStub as FC<NativeMenuCheckboxItemProps>,
      ItemIndicator: emptyStub as FC<NativeMenuItemIndicatorProps>,
      ItemImage: emptyStub as FC<NativeMenuItemImageProps>,
      Label: emptyStub as FC<NativeMenuLabelProps>,
      Arrow: emptyStub as FC<NativeMenuArrowProps>,
      Sub: emptyStub as FC<NativeMenuSubProps>,
      SubContent: emptyStub as FC<NativeMenuSubContentProps>,
      Preview: emptyStub as FC<ContextMenuPreviewProps>,
      Portal: emptyStub as FC<{ children: React.ReactNode }>,
      RadioGroup: emptyStub as FC<{ children: React.ReactNode }>,
      RadioItem: emptyStub as FC<{ children: React.ReactNode }>,
      Auxiliary: emptyStub as FC<NativeContextMenuAuxiliaryProps>,
    }),
  }
}

export const createNativeMenu = (
  MenuType: 'ContextMenu' | 'Menu'
): NativeMenuComponents => {
  void MenuType
  return createWebStubs()
}
