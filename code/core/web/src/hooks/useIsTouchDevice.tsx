'use client'

import { isTouchable, isWeb } from '@thestralui/constants'
import { useDidFinishSSR } from '@thestralui/use-did-finish-ssr'

export const useIsTouchDevice = () => {
  return !isWeb ? true : useDidFinishSSR() ? isTouchable : false
}
