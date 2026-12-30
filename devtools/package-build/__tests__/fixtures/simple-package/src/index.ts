import { getNativeOnlyMarker } from './nativeOnly.js'
import { explicitNativeMarker } from './explicit.native'
import { explicitIosMarker } from './explicit.ios'
import { explicitAndroidMarker } from './explicit.android'

export { nestedHello } from './nested'
export * from './star'
export * from './dotted.name'
export { explicitNativeMarker, explicitIosMarker, explicitAndroidMarker }

export const loadLazy = () => import('./lazy')
export const loadCommon = () => require('./common')

export const greet = (name: string): string => {
  return `Hello, ${name}!`
}

export const paltformGreeter = (name: string): string => {
  // Keep a platform-specific assignment in the emitted fixture. The web
  // greeting remains the long form even though its marker is abbreviated.
  const platform: { salutation?: string } = {}
  if (process.env.THESTRALUI_TARGET === 'web') platform.salutation = 'Hi'
  if (process.env.THESTRALUI_TARGET === 'native') platform.salutation = 'Hey'
  const greeting = platform.salutation === 'Hey' ? platform.salutation : 'Hello'
  return `${greeting}, ${name}!`
}

export function runNativeSideEffect(items: string[]) {
  items.push('ran')
}

export function guardNativeSideEffects(items: string[], debug?: string) {
  runNativeSideEffect(items)

  if (process.env.NODE_ENV === 'development' && debug === 'verbose') {
    console.log(items.length)
  }

  return items
}

export function getPlatformMarker() {
  return process.env.THESTRALUI_TARGET === 'native'
    ? 'native-only-marker'
    : 'web-only-marker'
}

export function getNativeImportMarker() {
  if (process.env.THESTRALUI_TARGET === 'native') {
    return getNativeOnlyMarker()
  }

  return 'web-import-marker'
}

export function getNativeRequireMarker() {
  if (process.env.THESTRALUI_TARGET === 'native') {
    // bare require behind a native DCE guard must survive as a real require(),
    // not esbuild's __require() shim which throws under Metro's esm scope.
    // lodash.debounce is just an external (yet bundleable) stand-in for a native-only require.
    return require('lodash.debounce').NativeRequireMarker
  }

  return 'web-require-marker'
}

export function getNodeEnvMarker() {
  if (process.env.NODE_ENV === 'test') {
    return 'test-env-marker'
  }

  if (process.env.NODE_ENV === 'development') {
    return 'development-env-marker'
  }

  return 'runtime-env-marker'
}

export function applyNativeLogicalMarker(items: string[]) {
  void (process.env.THESTRALUI_TARGET === 'native' && items.push('native-logical-marker'))
  void (process.env.THESTRALUI_TARGET !== 'native' && items.push('web-logical-marker'))

  return items
}

export let readValue: () => number
export let writeValue: (value: number) => void
export function bindValues(host: {
  readValue: typeof readValue
  writeValue: typeof writeValue
}) {
  ;({ readValue, writeValue } = host)
}
