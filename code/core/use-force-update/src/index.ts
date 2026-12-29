'use client'

import { useForceUpdate as useForceUpdateWithEnvironment } from './useForceUpdate'

export const isServerSide: boolean =
  process.env.THESTRALUI_TARGET === 'web' && typeof window === 'undefined'

export function useForceUpdate(): () => void {
  return useForceUpdateWithEnvironment(isServerSide)
}
