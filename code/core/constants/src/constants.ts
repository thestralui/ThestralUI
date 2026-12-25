export {
  isBrowser,
  isClient,
  isServer,
  isWeb,
  useIsomorphicLayoutEffect,
} from './webEnvironment'

export { isChrome, isTouchable, isWebTouchable } from './webBrowserCapabilities'

export { isAndroid, isNativeDesktop, isIos, isTV, platformMatches } from './webPlatform'
export { supportsDynamicColorIOS } from './webDynamicColor'

/**
 * Reflects Platform.OS. TV platforms are intentionally NOT separate values:
 * - Android TV has Platform.OS === 'android' (react-native-tvos behavior)
 * - tvOS has Platform.OS === 'ios' (react-native-tvos behavior)
 * Use `isTV` combined with `isAndroid`/`isIos` to detect specific TV platforms.
 */
export const currentPlatform: 'web' | 'ios' | 'native' | 'android' = 'web'
