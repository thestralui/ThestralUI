// The web target uses the composable DOM slider for every value count.
type Native = typeof import('./slider-platform.native')

export const iosRangeThumbSize = 0
export const useSliderPlatform: Native['useSliderPlatform'] = () => null
export const IOSRangeParts: Native['IOSRangeParts'] = () => null
export const renderSystemSlider: Native['renderSystemSlider'] = () => null
