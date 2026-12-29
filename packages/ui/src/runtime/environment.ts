import { normalizeColor as defaultNormalizeColor } from '@thestralui/core/style/to-css/normalizeColor'
import { useEffect } from 'react'
import type { PlatformDriver } from '@thestralui/contracts/input/pointer'

export let useIsomorphicLayoutEffect: typeof import('react').useLayoutEffect = useEffect

export let platformMatches: (name: string) => boolean = (name) =>
  name === (isWeb ? 'web' : 'native')

export let getPlatformDriver: () => PlatformDriver | null = () => null

export let isAndroid: boolean = process.env.EXPO_OS === 'android'

export let isClient: boolean

export let isIos: boolean = process.env.EXPO_OS === 'ios'

export let isNativeDesktop: boolean

export let isServer: boolean

export let isTouchable: boolean

export let isWeb: boolean = process.env.THESTRALUI_TARGET !== 'native'

export let supportsDynamicColorIOS: boolean

export let isTV: boolean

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
  ;({
    normalizeColor,
    useIsomorphicLayoutEffect,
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
