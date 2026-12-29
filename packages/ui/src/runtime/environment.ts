import { normalizeColor as defaultNormalizeColor } from '@thestralui/core/style/to-css/normalizeColor'
import { bindLayoutEffect, useIsomorphicLayoutEffect } from './layout-effect'
import type { PlatformDriver } from '@thestralui/contracts/input/pointer'

export { useIsomorphicLayoutEffect }

export let platformMatches: (name: string) => boolean = (name) =>
  name === (isWeb ? 'web' : 'native')

export let getPlatformDriver: () => PlatformDriver | null = () => null

// Static descriptors can be evaluated before setup, including in TV builds.
// The host supplies the actual runtime values in bindRuntimeEnvironment.
const target = process.env.EXPO_OS || process.env.TEST_NATIVE_PLATFORM
export let isAndroid: boolean = target === 'android' || target === 'androidtv'

export let isClient: boolean

export let isIos: boolean = target === 'ios' || target === 'tvos'

export let isNativeDesktop: boolean

export let isServer: boolean

export let isTouchable: boolean

export let isWeb: boolean = process.env.THESTRALUI_TARGET !== 'native'

export let supportsDynamicColorIOS: boolean

export let isTV: boolean = target === 'tvos' || target === 'androidtv'

export let normalizeColor = defaultNormalizeColor

export function bindRuntimeEnvironment(host: {
  normalizeColor: typeof normalizeColor
  useIsomorphicLayoutEffect: typeof useIsomorphicLayoutEffect
  platformMatches: typeof platformMatches
  getPlatformDriver: typeof getPlatformDriver
  isAndroid: typeof isAndroid
  isClient: typeof isClient
  isIos: typeof isIos
  isNativeDesktop: typeof isNativeDesktop
  isServer: typeof isServer
  isTouchable: typeof isTouchable
  isWeb: typeof isWeb
  supportsDynamicColorIOS: typeof supportsDynamicColorIOS
  isTV: typeof isTV
}) {
  bindLayoutEffect(host.useIsomorphicLayoutEffect)
  ;({
    normalizeColor,
    platformMatches,
    getPlatformDriver,
    isAndroid,
    isClient,
    isIos,
    isNativeDesktop,
    isServer,
    isTouchable,
    isWeb,
    supportsDynamicColorIOS,
    isTV,
  } = host)
}
