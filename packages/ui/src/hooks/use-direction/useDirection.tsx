// forked from https://github.com/radix-ui/primitives/blob/main/packages/react/direction/src/Direction.tsx

import { useDefaultDirection } from '../../runtime/hook-ports'
import * as React from 'react'

type Direction = 'ltr' | 'rtl'
const DirectionContext = React.createContext<Direction | undefined>(undefined)

interface DirectionProviderProps {
  children?: React.ReactNode
  dir: Direction
}

export const DirectionProvider: React.FC<DirectionProviderProps> = (props) => {
  const { dir, children } = props
  return <DirectionContext.Provider value={dir}>{children}</DirectionContext.Provider>
}

/** Pass null to let the platform decide when neither a prop nor a provider sets a direction. */
export function useDirection(
  localDir: Direction | undefined,
  fallback: null
): Direction | undefined
export function useDirection(localDir?: Direction, fallback?: Direction): Direction
export function useDirection(
  localDir?: Direction,
  fallback?: Direction | null
): Direction | undefined {
  const globalDir = React.useContext(DirectionContext)
  const override = localDir ?? globalDir ?? fallback
  const inherited = useDefaultDirection(override === undefined)
  return override === undefined ? inherited : (override ?? undefined)
}

export const Provider: React.FC<DirectionProviderProps> = DirectionProvider
