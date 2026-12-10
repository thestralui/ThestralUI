import type { SystemSymbolProps } from './systemSymbolTypes'

export function SystemSymbol({ children }: SystemSymbolProps & { testID?: string }) {
  return <>{children}</>
}
