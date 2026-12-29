import type { ComponentType, ReactElement } from 'react'

type SymbolProps = {
  name: string
  size: number
  color?: string | object
  weight?: string
  effect?: string
  trigger?: string | number | boolean
  testID?: string
  fitToFrame?: boolean
}

export let renderSystemSymbol: (
  SymbolHost: ComponentType<Record<string, unknown>>,
  android: boolean,
  processColor: (value: string) => unknown,
  props: SymbolProps
) => ReactElement

export function bindSymbol(host: { renderSystemSymbol: typeof renderSystemSymbol }) {
  ;({ renderSystemSymbol } = host)
}
