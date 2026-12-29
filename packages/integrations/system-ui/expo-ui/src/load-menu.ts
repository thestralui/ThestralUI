import type { ComponentType } from 'react'
import type { ExpoMenuViewProps } from './menu'
import type { createSwiftMenu } from './swift-menu'

type Renderer = ComponentType<ExpoMenuViewProps>

export function loadExpoMenu(
  isIOS: () => boolean,
  createSwift: (options: Parameters<typeof createSwiftMenu>[0]) => Renderer,
  androidMenuView: (load: () => Renderer) => Renderer
): Renderer | null {
  try {
    return isIOS()
      ? createSwift({
          swiftUI: require('@expo/ui/swift-ui'),
          modifiers: require('@expo/ui/swift-ui/modifiers'),
        })
      : androidMenuView(() => require('@expo/ui/community/menu').MenuView)
  } catch {
    return null
  }
}
