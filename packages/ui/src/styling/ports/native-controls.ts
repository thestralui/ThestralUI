import { createElement } from 'react'
import type { NativePortalHostProps } from '@thestralui/contracts/overlay/portal'
import type {
  NativeMenuAdapter as MenuAdapter,
  NativeMenuModule as MenuModule,
} from '@thestralui/contracts/system-ui/menus'
import type {
  SafeAreaInsets,
  SafeAreaFrame,
} from '@thestralui/contracts/environment/insets'
import type { ScrollViewProps, ViewProps } from '../types/native'
import type { ExpoMenuViewProps } from '../../runtime/ports/menu'
import type { ComponentType, ReactNode } from 'react'
import type { NativeControl } from '@thestralui/core/controls/decide'

export let controlHost: <Props extends object = Record<string, unknown>>(
  name: NativeControl
) => ComponentType<Props> | null = () => null

export let nativeControlView: <Props extends object = Record<string, unknown>>(
  name: NativeControl
) => ComponentType<Props> = function deferredControl<Props extends object>(
  name: NativeControl
) {
  let Host: ComponentType<Props> | undefined
  return function NativeControlView(props: Props) {
    if (nativeControlView === deferredControl) {
      throw new Error('Call createThestralUI before rendering native controls.')
    }
    Host ??= nativeControlView<Props>(name)
    return createElement(Host, props)
  }
}

export let controlText: (node: ReactNode) => string

type MenuPart = ComponentType<object>
export type NativeMenuModule = MenuModule<MenuPart>
type NativeMenuAdapter = MenuAdapter<MenuPart>

export let getNativeMenuAdapter: () => NativeMenuAdapter | null

export let requireNativeMenu: (
  name: 'Menu' | 'ContextMenuRoot'
) => NativeMenuModule | null

export let usesNativeMenus: () => boolean

export let createExpoUIMenuAdapter: (options: {
  MenuView: ComponentType<ExpoMenuViewProps>
}) => NativeMenuAdapter

export let PressBoundary: ComponentType<
  ViewProps & { enabled?: boolean; stopPropagation?: boolean; debugName?: string | null }
>

export let unstable_claimExternalPressOwnership: (name?: string | null) => object

export let unstable_releaseExternalPressOwnership: (
  token: object | null | undefined,
  name?: string | null
) => void

export let NativePortalHost: ComponentType<NativePortalHostProps>

export interface GestureState {
  enabled: boolean
  Gesture: { Pan(): unknown }
  GestureDetector: ComponentType<{ gesture: unknown; children?: ReactNode }>
  ScrollView: ComponentType<ScrollViewProps>
  RootView: ComponentType<ViewProps>
}

export let getGestureHandler: () => {
  readonly isEnabled: boolean
  readonly state: GestureState
}

export let getBurnt: () => {
  readonly isEnabled: boolean
  readonly state: {
    toast: ((options: object) => void) | null
    dismissAllAlerts: (() => void) | null
  }
}

export let getSafeArea: () => {
  readonly state: {
    useSafeAreaInsets: (() => SafeAreaInsets) | null
    useSafeAreaFrame: (() => SafeAreaFrame) | null
  }
  subscribe(listener: () => void): () => void
  getInsets(): SafeAreaInsets
  getFrame(): SafeAreaFrame
}

export let getPortal: () => { readonly state: { type: 'teleport' | 'legacy' | null } }

export function bindStylingPortsNativeControls(host: {
  controlHost: typeof controlHost
  nativeControlView: typeof nativeControlView
  controlText: typeof controlText
  getNativeMenuAdapter: typeof getNativeMenuAdapter
  requireNativeMenu: typeof requireNativeMenu
  usesNativeMenus: typeof usesNativeMenus
  createExpoUIMenuAdapter: typeof createExpoUIMenuAdapter
  PressBoundary: typeof PressBoundary
  unstable_claimExternalPressOwnership: typeof unstable_claimExternalPressOwnership
  unstable_releaseExternalPressOwnership: typeof unstable_releaseExternalPressOwnership
  NativePortalHost: typeof NativePortalHost
  getGestureHandler: typeof getGestureHandler
  getBurnt: typeof getBurnt
  getSafeArea: typeof getSafeArea
  getPortal: typeof getPortal
}) {
  ;({
    controlHost,
    nativeControlView,
    controlText,
    getNativeMenuAdapter,
    requireNativeMenu,
    usesNativeMenus,
    createExpoUIMenuAdapter,
    PressBoundary,
    unstable_claimExternalPressOwnership,
    unstable_releaseExternalPressOwnership,
    NativePortalHost,
    getGestureHandler,
    getBurnt,
    getSafeArea,
    getPortal,
  } = host)
}
