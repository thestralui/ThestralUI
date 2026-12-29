import type { Backdrop } from '@thestralui/contracts/system-ui/effects'

export let regularBlur: string

export let clearBlur: string

export let glassEffects: () => Backdrop

export function bindEffects(host: {
  regularBlur: typeof regularBlur
  clearBlur: typeof clearBlur
  glassEffects: typeof glassEffects
}) {
  ;({ regularBlur, clearBlur, glassEffects } = host)
}
