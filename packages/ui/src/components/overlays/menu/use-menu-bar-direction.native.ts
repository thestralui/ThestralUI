import { useDirection } from '../../../hooks/use-direction'
import type { ThestralUIElement } from '../../../styling/types/types'
import type { Ref } from 'react'

export function useMenuBarDirection(
  localDir: 'ltr' | 'rtl' | undefined,
  ref?: Ref<ThestralUIElement>
) {
  const dir = useDirection(localDir)
  return { dir, frameProps: { ref, direction: dir } }
}
