import { hooks } from '../setupHooks'

export const setElementProps = (node: unknown) => {
  hooks.setElementProps?.(node)
}
