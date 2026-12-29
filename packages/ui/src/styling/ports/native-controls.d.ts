import type { NativePortalHostProps } from '../../../../contracts/src/overlay/portal'
import type {
  NativeMenuAdapter as MenuAdapter,
  NativeMenuModule as MenuModule,
} from '../../../../contracts/src/system-ui/menus'
import type {
  SafeAreaInsets,
  SafeAreaFrame,
} from '../../../../contracts/src/environment/insets'
import type { ScrollViewProps, ViewProps } from '../types/native'
import type { ExpoMenuViewProps } from '../../runtime/ports/menu'
import type { ComponentType, ReactNode } from 'react'
import type { NativeControl } from '../../../../core/src/controls/decide'
export function controlHost<Props extends object = Record<string, unknown>>(
  name: NativeControl
): ComponentType<Props> | null
export function nativeControlView<Props extends object = Record<string, unknown>>(
  name: NativeControl
): ComponentType<Props>
export function controlText(node: ReactNode): string

type MenuPart = ComponentType<object>
export type NativeMenuModule = MenuModule<MenuPart>
type NativeMenuAdapter = MenuAdapter<MenuPart>
export function getNativeMenuAdapter(): NativeMenuAdapter | null
export function requireNativeMenu(
  name: 'Menu' | 'ContextMenuRoot'
): NativeMenuModule | null
export function usesNativeMenus(): boolean
export function createExpoUIMenuAdapter(options: {
  MenuView: ComponentType<ExpoMenuViewProps>
}): NativeMenuAdapter
export const PressBoundary: ComponentType<
  ViewProps & { enabled?: boolean; stopPropagation?: boolean; debugName?: string | null }
>
export function unstable_claimExternalPressOwnership(name?: string | null): object
export function unstable_releaseExternalPressOwnership(
  token: object | null | undefined,
  name?: string | null
): void
export const NativePortalHost: ComponentType<NativePortalHostProps>

export interface GestureState {
  enabled: boolean
  Gesture: { Pan(): unknown }
  GestureDetector: ComponentType<{ gesture: unknown; children?: ReactNode }>
  ScrollView: ComponentType<ScrollViewProps>
  RootView: ComponentType<ViewProps>
}
export function getGestureHandler(): {
  readonly isEnabled: boolean
  readonly state: GestureState
}
export function isKeyboardControllerEnabled(): boolean
export function getKeyboardControllerState(): {
  KeyboardController?: { dismiss?(): void | Promise<void> }
}
export function getBurnt(): {
  readonly isEnabled: boolean
  readonly state: {
    toast: ((options: object) => void) | null
    dismissAllAlerts: (() => void) | null
  }
}
export function getSafeArea(): {
  readonly state: {
    useSafeAreaInsets: (() => SafeAreaInsets) | null
    useSafeAreaFrame: (() => SafeAreaFrame) | null
  }
  subscribe(listener: () => void): () => void
  getInsets(): SafeAreaInsets
  getFrame(): SafeAreaFrame
}
export function getPortal(): { readonly state: { type: 'teleport' | 'legacy' | null } }
