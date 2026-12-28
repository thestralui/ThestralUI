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

export type NativeValue<Target extends NativePlatform = NativePlatform> =
  | boolean
  | Target
  | Target[]

export function selectNativePlatform(
  nativeProp: NativeValue | undefined,
  platform: ExplicitNativePlatform
): ExplicitNativePlatform | null {
  if (!nativeProp) return null
  if (nativeProp === true) return platform
  const requested = Array.isArray(nativeProp) ? nativeProp : [nativeProp]
  return requested.includes(platform) ||
    (platform !== 'web' && requested.includes('mobile'))
    ? platform
    : null
}
