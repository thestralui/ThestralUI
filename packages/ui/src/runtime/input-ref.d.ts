import type { ThestralUIElementMethods } from '../../../contracts/src/rendering/host'

export interface TextInputInstance extends ThestralUIElementMethods {
  clear(): void
  isFocused(): boolean
  setSelection(start: number, end: number): void
}
