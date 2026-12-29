import type { ComponentType } from 'react'
import type { SliderResponderProps } from './slider.types'

export let SliderResponder: ComponentType<SliderResponderProps>

export function bindSliderResponder(host: typeof SliderResponder) {
  SliderResponder = host
}
