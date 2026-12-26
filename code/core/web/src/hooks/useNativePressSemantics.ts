import type { GetStyleResult, StaticConfig } from '../types'

export function useNativePressSemantics(
  _viewProps: GetStyleResult['viewProps'] | undefined,
  _config: StaticConfig,
  _disabled: boolean | undefined
) {}

export function useInsideNativeMenu(): boolean {
  return false
}
