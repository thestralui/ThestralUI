import { useDirection } from '@thestralui/use-direction'
import type { ThestralUIElement } from '@thestralui/web'
import type { Ref } from 'react'

export function useMenuBarDirection(
  localDir: 'ltr' | 'rtl' | undefined,
  ref?: Ref<ThestralUIElement>
) {
  return { dir: useDirection(localDir), frameProps: { ref } }
}
