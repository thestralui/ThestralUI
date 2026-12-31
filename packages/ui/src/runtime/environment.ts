import { normalizeColor as defaultNormalizeColor } from '@thestralui/core/style/to-css/normalizeColor'
import type { PlatformDriver } from '@thestralui/contracts/input/pointer'

export { useIsomorphicLayoutEffect } from './layout-effect'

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

// The package build fixes the renderer target. Simulated devices only change the host flags.
export const isWeb: boolean = process.env.THESTRALUI_TARGET !== 'native'

export let supportsDynamicColorIOS: boolean

export let isTV: boolean = target === 'tvos' || target === 'androidtv'

export let normalizeColor = defaultNormalizeColor

export function bindRuntimeEnvironment(host: {
  normalizeColor: typeof normalizeColor
  platformMatches: typeof platformMatches
  getPlatformDriver: typeof getPlatformDriver
  isAndroid: typeof isAndroid
  isClient: typeof isClient
  isIos: typeof isIos
  isNativeDesktop: typeof isNativeDesktop
  isServer: typeof isServer
  isTouchable: typeof isTouchable
  supportsDynamicColorIOS: typeof supportsDynamicColorIOS
  isTV: typeof isTV
}) {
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
    supportsDynamicColorIOS,
    isTV,
  } = host)
}
