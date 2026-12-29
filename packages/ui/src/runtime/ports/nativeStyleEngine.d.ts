import type {
  NativeStyleEngine,
  NativeStyleEngineLinkHandle,
  NativeStyleThemeMapping,
  NativeViewStateUpdate,
} from '../../../../contracts/src/styling/mounted-styles'

export type { NativeStyleEngineLinkHandle, NativeStyleThemeMapping }

export interface NativeStyleLinkState {
  mapping: NativeStyleThemeMapping
  scopeId: string
  stateName: string
  theme: Record<string, unknown>
}

export function getNativeStyleEngine(): NativeStyleEngine | null
export function nativeStyleMountMode(): 'discover' | 'ref'
export function captureNativeStyleRoot(node: unknown): void
export function createNativeStyleLinkState(
  mapping: NativeStyleThemeMapping,
  scopeId: string,
  stateName: string,
  theme: Record<string, unknown>
): NativeStyleLinkState
export function registerNativeStyle(style: object, state: NativeStyleLinkState): void
export function linkNativeStyleHost(host: unknown, state: NativeStyleLinkState): void
export function updateNativeStyleLink(
  ref: {
    nativeLink?: NativeStyleEngineLinkHandle | null
    nativeStyleUpdate?: unknown
    nativePushedKeys?: Set<string>
    nativeHost?: unknown
    nativeResync?: () => void
  },
  host: unknown
): void
export function queueNativeViewState(entry: NativeViewStateUpdate): void
export function supersedeNativeViewStates(id: number): void
export function updateNativeStyleScope(
  scopeId: string,
  stateName: string,
  theme: object
): void
export function removeNativeStyleScope(scopeId: string): void
export function resolveNativeStyleMapping(
  mapping: NativeStyleThemeMapping,
  stateName: string,
  theme: Record<string, unknown>
): Record<string, unknown>
export function normalizeNativeStyle(
  style: Record<string, unknown>,
  reset?: boolean
): Record<string, unknown>
export const nativeTextInputColorProps: Readonly<Record<string, string>>
