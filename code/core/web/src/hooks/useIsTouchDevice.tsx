'use client'

import { isTouchable, isWeb } from '@thestralui/constants'
import { useDidFinishSSR } from '@thestralui/use-did-finish-ssr'

function useWebTouchDevice() {
  return useDidFinishSSR() ? isTouchable : false
}

export const useIsTouchDevice: () => boolean = isWeb ? useWebTouchDevice : () => true
