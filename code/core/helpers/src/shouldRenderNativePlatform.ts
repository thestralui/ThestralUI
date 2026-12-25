import { getNativeCapabilities } from '@thestralui/constants'

// these types and helpers are to be used on the components that support the `native` prop
// some usage examples are:
// `<Component native` means render natively on any platform if possible
// `<Component native={false}` means opt out of native
// `<Component native="web"` means render natively on web if possible
// `<Component native={["web", "android"]}` means render natively on web and android if possible
// `<Component native={["mobile"]}` means render natively on mobile (android or ios) if possible

export type NativePlatform =
  | 'web'
  | 'mobile' // called 'mobile' instead of 'native' because things could be 'native' to web as well
  | 'android'
  | 'ios'

export type ExplicitNativePlatform = Exclude<NativePlatform, 'mobile'>

export type NativeValue<Platform extends NativePlatform = NativePlatform> =
  | boolean
  | Platform
  | Platform[]

/**
 *
 * takes in what user has inputted the native-supporting component and returns the name of the native platform we should render
 *
 * @example ['android'] => 'android' (when current platform is android)
 * @example ['android'] => null      (when current platform is not android)
 * @example ['mobile']  => 'ios'     (when current platform is ios)
 *
 * @param supportedSpecificNativeValues the platforms your component/system supports
 * @param nativeProp the platforms your user is requesting you to use
 * @returns
 */
export function shouldRenderNativePlatform(
  nativeProp?: NativeValue
): ExplicitNativePlatform | null {
  if (!nativeProp) return null
  const platform =
    process.env.THESTRALUI_TARGET === 'web' ? 'web' : getNativeCapabilities().platform
  if (nativeProp === true) return platform
  const requested = Array.isArray(nativeProp) ? nativeProp : [nativeProp]
  return requested.includes(platform) ||
    (platform !== 'web' && requested.includes('mobile'))
    ? platform
    : null
}
