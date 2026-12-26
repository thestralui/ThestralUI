import { hooks } from '../setupHooks'
import type { ThestralUIElement } from '../types'

export const setElementProps = (node: ThestralUIElement | null) => {
  hooks.setElementProps?.(node)
}
