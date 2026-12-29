import type { PlatformDriver } from '../../../contracts/src/input/pointer'

export const useIsomorphicLayoutEffect: typeof import('react').useLayoutEffect
export function platformMatches(name: string): boolean
export function getPlatformDriver(): PlatformDriver | null
export const isAndroid: boolean
export const isClient: boolean
export const isIos: boolean
export const isNativeDesktop: boolean
export const isServer: boolean
export const isTouchable: boolean
export const isWeb: boolean
export const supportsDynamicColorIOS: boolean
export const isTV: boolean
