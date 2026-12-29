import type { SystemSymbolProps } from './system-symbol-types'

export function SystemSymbol({ children }: SystemSymbolProps & { testID?: string }) {
  return <>{children}</>
}
