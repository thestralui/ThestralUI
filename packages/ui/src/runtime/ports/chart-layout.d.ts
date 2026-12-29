import type { ComponentRef } from 'react'

export function observeChart(
  element: unknown,
  setWidth: (width: number) => void,
  setFontSize: (size: number) => void
): (() => void) | undefined
export function hasChartFocus(element: unknown): boolean
export function chartOffset(
  node: {
    getBoundingClientRect(): {
      left: number
    }
  },
  clientX: number
): number
