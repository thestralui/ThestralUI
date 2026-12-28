import { nativeOnlyProps } from '../vocabulary/nativeOnlyProps'
export const HOC_CLASSNAME_MARKER = 'data-thestralui-hoc-class'

/**
 * These are props that dont pass down below ThestralUI styled components
 */
export function skippedProps(
  target: string | undefined,
  mode: string | undefined,
  webPropsToSkip: object
) {
  const skipProps: Partial<Record<string, 1>> = {
    untilMeasured: 1,
    transition: 1,
    space: 1,
    animatedBy: 1,
    displayName: 1,
    disableClassName: 1,
    debug: 1,
    _outerTheme: 1,
    disableOptimization: 1,
    disableNativeStyle: 1,
    render: 1,
    style: 1, // handled after the prop loop to preserve authored order
    [HOC_CLASSNAME_MARKER]: 1,
    group: 1,
    container: 1,
    animatePresence: 1,
  }

  if (mode === 'test') {
    skipProps['data-test-renders'] = 1
  }

  if (mode === 'development') {
    skipProps['__thestraluiStyleDebugReceipt'] = 1
  }

  // Skip web-only props on native
  if (target === 'native') {
    Object.assign(skipProps, webPropsToSkip)
  }

  // Skip native-only props on web
  if (target === 'web') {
    Object.assign(skipProps, nativeOnlyProps)
  }
  return skipProps
}
