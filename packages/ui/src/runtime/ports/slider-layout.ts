import type { ComponentRef } from 'react'

export let observeSlider: (
  host: unknown,
  measureLayout: () => void
) => (() => void) | undefined

export let preventRailScroll: (
  host: unknown,
  touchAction: string
) => (() => void) | undefined

export let focusLeftRail: (node: unknown) => boolean | null

export let notifySliderInput: (input: ComponentRef<'input'>) => void

export function bindSliderLayout(host: {
  observeSlider: typeof observeSlider
  preventRailScroll: typeof preventRailScroll
  focusLeftRail: typeof focusLeftRail
  notifySliderInput: typeof notifySliderInput
}) {
  ;({ observeSlider, preventRailScroll, focusLeftRail, notifySliderInput } = host)
}
