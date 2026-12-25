import type { Context, ReactElement } from 'react'

// A skin may supply native body typography for its subtree without changing
// the theme used to color backgrounds, icons or other controls.
export type NativeTextDefaults = {
  inline?: boolean
  style: {
    color?: unknown
    fontSize?: number
    lineHeight?: number
    letterSpacing?: number
    includeFontPadding?: boolean
  }
  render: (props: Record<string, any>) => ReactElement | null
}

export const NativeTextStyleContext: Context<NativeTextDefaults | null> | undefined =
  undefined
export function useNativeTextStyle(
  _ancestor?: Context<boolean>,
  _enabled = true
): NativeTextDefaults | null {
  return null
}
