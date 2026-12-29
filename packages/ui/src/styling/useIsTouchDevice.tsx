'use client'

import { isTouchable, isWeb } from '../runtime/environment'
import { useDidFinishSSR } from '../runtime/hydration'

function useWebTouchDevice() {
  return useDidFinishSSR() ? isTouchable : false
}

export const useIsTouchDevice: () => boolean = isWeb ? useWebTouchDevice : () => true
