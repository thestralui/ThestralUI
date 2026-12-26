import type { ThemeProps, ThemeState } from '../types'

export function ThemeDebug({
  themeState,
  themeProps,
  children,
}: {
  themeState: ThemeState
  themeProps: ThemeProps
  children: any
}): any
export function ThemeDebug({ children }: { children: any }) {
  return children
}

ThemeDebug['displayName'] = 'ThemeDebug'
