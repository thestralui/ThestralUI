import { controlHost } from '../../../styling/ports/native-controls'
import type { ComponentProps } from 'react'
import { createElement, type ComponentType } from 'react'
import { PixelRatio } from '../../../styling/ports/native-host'
import { Platform, View } from './navigation-primitives'
import type { SectionReaderProps } from './scroll-focus-region'

import { scrollFocus } from '../../../runtime/ports/scroll-focus'

function makeRegions() {
  return scrollFocus<ComponentProps<typeof View>, SectionReaderProps>(
    Platform.OS === 'android',
    View,
    controlHost,
    (height) => PixelRatio.roundToNearestPixel(height)
  )
}
let regions: ReturnType<typeof makeRegions> | undefined
function getRegions() {
  return (regions ??= makeRegions())
}
export function mediaLayoutHeight(height: number) {
  return getRegions().mediaLayoutHeight(height)
}
export function ScrollFocusRegion(props: ComponentProps<typeof View>) {
  return createElement(getRegions().ScrollFocusRegion, props)
}
export function getSectionReaderGroup(): ComponentType<SectionReaderProps> | undefined {
  return getRegions().SectionReaderGroup
}
