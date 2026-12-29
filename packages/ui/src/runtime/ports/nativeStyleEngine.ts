import type {
  NativeStyleEngine,
  NativeStyleEngineLinkHandle,
  NativeStyleThemeMapping,
  NativeViewStateUpdate,
} from '@thestralui/contracts/styling/mounted-styles'

export type { NativeStyleEngineLinkHandle, NativeStyleThemeMapping }

export interface NativeStyleLinkState {
  mapping: NativeStyleThemeMapping
  scopeId: string
  stateName: string
  theme: Record<string, unknown>
}

export let getNativeStyleEngine: () => NativeStyleEngine | null = () => null

export let nativeStyleMountMode: () => 'discover' | 'ref'

export let captureNativeStyleRoot: (node: unknown) => void

export let createNativeStyleLinkState: (
  mapping: NativeStyleThemeMapping,
  scopeId: string,
  stateName: string,
  theme: Record<string, unknown>
) => NativeStyleLinkState

export let registerNativeStyle: (style: object, state: NativeStyleLinkState) => void

export let linkNativeStyleHost: (host: unknown, state: NativeStyleLinkState) => void

export let updateNativeStyleLink: (
  ref: {
    nativeLink?: NativeStyleEngineLinkHandle | null
    nativeStyleUpdate?: unknown
    nativePushedKeys?: Set<string>
    nativeHost?: unknown
    nativeResync?: () => void
  },
  host: unknown
) => void

export let queueNativeViewState: (entry: NativeViewStateUpdate) => void

export let supersedeNativeViewStates: (id: number) => void

export let updateNativeStyleScope: (
  scopeId: string,
  stateName: string,
  theme: object
) => void

export let removeNativeStyleScope: (scopeId: string) => void

export let resolveNativeStyleMapping: (
  mapping: NativeStyleThemeMapping,
  stateName: string,
  theme: Record<string, unknown>
) => Record<string, unknown>

export let normalizeNativeStyle: (
  style: Record<string, unknown>,
  reset?: boolean
) => Record<string, unknown>

export let nativeTextInputColorProps: Readonly<Record<string, string>>

export function bindNativeStyleEngine(host: {
  getNativeStyleEngine: typeof getNativeStyleEngine
  nativeStyleMountMode: typeof nativeStyleMountMode
  captureNativeStyleRoot: typeof captureNativeStyleRoot
  createNativeStyleLinkState: typeof createNativeStyleLinkState
  registerNativeStyle: typeof registerNativeStyle
  linkNativeStyleHost: typeof linkNativeStyleHost
  updateNativeStyleLink: typeof updateNativeStyleLink
  queueNativeViewState: typeof queueNativeViewState
  supersedeNativeViewStates: typeof supersedeNativeViewStates
  updateNativeStyleScope: typeof updateNativeStyleScope
  removeNativeStyleScope: typeof removeNativeStyleScope
  resolveNativeStyleMapping: typeof resolveNativeStyleMapping
  normalizeNativeStyle: typeof normalizeNativeStyle
  nativeTextInputColorProps: typeof nativeTextInputColorProps
}) {
  ;({
    getNativeStyleEngine,
    nativeStyleMountMode,
    captureNativeStyleRoot,
    createNativeStyleLinkState,
    registerNativeStyle,
    linkNativeStyleHost,
    updateNativeStyleLink,
    queueNativeViewState,
    supersedeNativeViewStates,
    updateNativeStyleScope,
    removeNativeStyleScope,
    resolveNativeStyleMapping,
    normalizeNativeStyle,
    nativeTextInputColorProps,
  } = host)
}
