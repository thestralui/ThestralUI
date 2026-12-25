import type { ComponentType } from 'react'
import type { ExpoMenuViewProps } from './expoUIMenuAdapter'

export function platformMenuView(
  MenuView: ComponentType<ExpoMenuViewProps>
): ComponentType<ExpoMenuViewProps> {
  return MenuView
}
