import type { ComponentRef } from 'react'

export function observeSlider(
  host: unknown,
  measureLayout: () => void
): (() => void) | undefined
export function preventRailScroll(
  host: unknown,
  touchAction: string
): (() => void) | undefined
export function focusLeftRail(node: unknown): boolean | null
export function notifySliderInput(input: ComponentRef<'input'>): void
