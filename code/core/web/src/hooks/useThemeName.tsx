import type { ThemeName } from '../types'
import { useThemeState } from './useThemeState'

// A name or scheme reader follows its provider without tracking individual tokens.
const followProvider = { forceClassName: true }
const noTrackedKeys = { current: null }

export function useThemeName(): ThemeName {
  return useThemeState(followProvider, false, noTrackedKeys).name || ''
}

export function useThemeScheme() {
  return useThemeState(followProvider, false, noTrackedKeys).scheme
}
