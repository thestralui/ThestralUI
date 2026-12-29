'use client'

import { useForceUpdate as useForceUpdateWithEnvironment } from '@thestralui/ui/hooks/use-force-update/index'

export const isServerSide: boolean =
  process.env.THESTRALUI_TARGET === 'web' && typeof window === 'undefined'

export function useForceUpdate(): () => void {
  return useForceUpdateWithEnvironment(isServerSide)
}
