export { isBrowser, isClient, isServer, isWeb, useIsomorphicLayoutEffect, } from './webEnvironment.js';
export { isChrome, isTouchable, isWebTouchable } from './webBrowserCapabilities.js';
export { isAndroid, isNativeDesktop, isIos, isTV, platformMatches } from './webPlatform.js';
export { supportsDynamicColorIOS } from './webDynamicColor.js';
/**
 * Reflects Platform.OS. TV platforms are intentionally NOT separate values:
 * - Android TV has Platform.OS === 'android' (react-native-tvos behavior)
 * - tvOS has Platform.OS === 'ios' (react-native-tvos behavior)
 * Use `isTV` combined with `isAndroid`/`isIos` to detect specific TV platforms.
 */
export declare const currentPlatform: 'web' | 'ios' | 'native' | 'android';
//# sourceMappingURL=constants.d.ts.map