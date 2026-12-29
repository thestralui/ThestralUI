'use client'

export * from './slider.parts'
export { SliderContext } from './slider.constants'
// for static extract to find, must export
export { SliderFrame } from './slider-impl'
export type {
  SliderProps,
  SliderHorizontalProps,
  SliderVerticalProps,
  SliderTrackProps,
} from './slider.types'
