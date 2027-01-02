'use client'

import { useContext } from 'react'
import type { ThemeName } from '../types/types'
import { getThemeStateContext, useThemeState } from './useThemeState'

// A name or scheme reader follows its provider without tracking individual tokens.
const followProvider = { forceClassName: true }
const noTrackedKeys = { current: null }

export function useThemeName(): ThemeName {
  return useThemeState(followProvider, false, noTrackedKeys).name || ''
}

export function useThemeScheme() {
  return useOptionalThemeState().scheme
}

export function useOptionalThemeState() {
  // Native adapter roots can also be rendered without a styled provider.
  // In that case an unset scheme lets the OS resolve the default appearance.
  const standalone = !useContext(getThemeStateContext())
  return useThemeState(
    standalone ? { passThrough: true } : followProvider,
    standalone,
    noTrackedKeys
  )
}
