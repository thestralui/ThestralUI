import { useLayoutEffect } from 'react'
import type { ThemeState } from '../types/types'
import {
  removeNativeStyleScope,
  updateNativeStyleScope,
} from '../../runtime/ports/nativeStyleEngine'

// Dispatch after the provider commits. The adapter owns its scope mirror and
// publishes mounted styles in the same transaction, before descendants paint.
export const useNativeThemeScope =
  process.env.THESTRALUI_TARGET === 'native'
    ? function useNativeThemeScope({ id, name, theme }: ThemeState, disabled?: boolean) {
        useLayoutEffect(() => {
          if (disabled) return
          updateNativeStyleScope(id, name, theme)
          return () => removeNativeStyleScope(id)
        }, [id, name, theme, disabled])
      }
    : () => {}
