import type { ComponentType } from 'react'
import type { ExpoMenuViewProps } from './expoUIMenuAdapter'

export function androidMenuView(
  load: () => ComponentType<ExpoMenuViewProps>
): ComponentType<ExpoMenuViewProps> {
  return load()
}

export function platformMenuView(
  MenuView: ComponentType<ExpoMenuViewProps>
): ComponentType<ExpoMenuViewProps> {
  return MenuView
}
