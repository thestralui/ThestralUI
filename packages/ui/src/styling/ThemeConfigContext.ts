import { createContext, useContext } from 'react'
import { runtimeState } from '../runtime/runtime'
import { getConfig } from './config'
import type { ThestralUIInternalConfig } from './types/types'

export const ThemeConfigContext = createContext<ThestralUIInternalConfig | null>(null)

export function getThemeConfigContext() {
  return (runtimeState().configContext ??=
    ThemeConfigContext) as typeof ThemeConfigContext
}

export function useThemeConfig() {
  return useContext(getThemeConfigContext()) ?? getConfig()
}
