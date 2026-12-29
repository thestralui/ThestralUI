import { createContext, useContext } from 'react'
import { getConfig } from './config'
import type { ThestralUIInternalConfig } from './types/types'

export const ThemeConfigContext = createContext<ThestralUIInternalConfig | null>(null)

export function useThemeConfig() {
  return useContext(ThemeConfigContext) ?? getConfig()
}
