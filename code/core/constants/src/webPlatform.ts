export const isNativeDesktop: boolean = false

// The web renderer can simulate device platforms for platform-specific consumers.
const platform = process.env.TEST_NATIVE_PLATFORM

export const isAndroid: boolean = platform === 'android' || platform === 'androidtv'
export const isIos: boolean = platform === 'ios' || platform === 'tvos'
export const isTV: boolean = platform === 'androidtv' || platform === 'tvos'
export const supportsDynamicColorIOS: boolean =
  isIos || process.env.THESTRALUI_DYNAMIC_COLOR_IOS === '1'

export function platformMatches(name: string): boolean {
  if (name === 'web') return true
  if (name === 'ios') return isIos
  if (name === 'android') return isAndroid
  if (name === 'tvos' || name === 'androidtv') return name === platform
  return name === 'tv' && isTV
}
