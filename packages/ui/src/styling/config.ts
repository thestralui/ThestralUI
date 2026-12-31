import { currentRuntime, getRuntime } from '../runtime/runtime'
import { isWeb } from '../runtime/environment'
import { MISSING_THEME_MESSAGE } from '../runtime/constants'
import type {
  AnimationDriver,
  GenericThestralUISettings,
  ThestralUIInternalConfig,
  Token,
  Tokens,
  TokensParsed,
} from './types/types'
import { formatDiagnostic } from '../runtime/formatDiagnostic'
import { prepareConfigRevision } from './grammarConfig'

const isProd = process.env.NODE_ENV === 'production'

export type StyleCompat = 'legacy' | 'react-native' | 'web'

export const runtime = () => getRuntime<ThestralUIInternalConfig>()

const haventCalledErrorMessage =
  !isProd && process.env.NODE_ENV === 'development'
    ? `
Haven't called createThestralUI yet. ${MISSING_THEME_MESSAGE}
`
    : `❌ Error 001`

// Bundlers can load multiple copies. Read the most recently published config
// even when this copy has already initialized its own local config.
export const getConfigMaybe = (): ThestralUIInternalConfig | null => {
  const shared = currentRuntime<ThestralUIInternalConfig>()
  if (
    !isProd &&
    process.env.NODE_ENV === 'development' &&
    shared?.config &&
    !shared.configuredBy?.has(setConfig)
  ) {
    // defer warning - if createThestralUI runs in THIS instance, it's HMR (safe)
    // if it never runs, it's a true duplicate (warn)
    if (shared.evaluationConfig !== shared.config && !shared.warned && !shared.pending) {
      shared.pending = setTimeout(() => {
        if (!shared.configuredBy?.has(setConfig) && !shared.warned) {
          shared.warned = true
          console.warn(
            `⚠️⚠️⚠️⚠️⚠️

ThestralUI: Using global config fallback. This may indicate duplicate thestralui instances (e.g., from Vite SSR bundling). This is handled automatically, but likely causes issues!

⚠️⚠️⚠️⚠️⚠️`
          )
        }
        shared.pending = undefined
      }, 500)
    }
  }
  return shared?.config ?? null
}

export const getSetting = <Key extends keyof GenericThestralUISettings>(
  key: Key
): GenericThestralUISettings[Key] => {
  const config = getConfigMaybe()
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!config) throw new Error(haventCalledErrorMessage)
  }
  return config!.settings[key]
}

export function getStyleCompat(): StyleCompat {
  const config = getConfigMaybe()
  return config?.settings?.styleCompat || 'web'
}

export const setConfig = (next: ThestralUIInternalConfig) => {
  const shared = runtime()
  if (!isProd && process.env.NODE_ENV === 'development') {
    ;(shared.configuredBy ??= new WeakSet()).add(setConfig)
  }
  const previousGlobal = shared.config
  prepareConfigRevision(next)
  if (shared.config !== previousGlobal) return
  shared.config = next
  if (process.env.THESTRALUI_ENVIRONMENT === 'thestralui') {
    shared.evaluationConfig = next
  }
}

export const setConfigFont = (name: string, font: any, fontParsed: any) => {
  const config = getConfigMaybe()
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!config) throw new Error(haventCalledErrorMessage)
  }
  config!.fonts[name] = font
  config!.fontsParsed[name] = fontParsed
  prepareConfigRevision(config!)
}

export const getConfig = () => {
  const config = getConfigMaybe()
  if (!config) {
    throw new Error(
      process.env.NODE_ENV === 'development'
        ? formatDiagnostic(
            'Err0',
            'ThestralUIConfig',
            'no config is available',
            'Call createThestralUI before rendering and deduplicate ThestralUI package versions',
            'config',
            config
          )
        : 'Err0: no config is available'
    )
  }
  return config
}

export function setTokens(next: TokensParsed) {
  runtime().tokens = next
}

// During setup, token parsing can precede publication of the completed config.
const getTokensParsed = (): TokensParsed =>
  getConfigMaybe()?.tokensParsed ?? (currentRuntime()?.tokens as TokensParsed)

export const getTokens = (): TokensParsed => {
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!getConfigMaybe()) throw new Error(haventCalledErrorMessage)
  }
  return getTokensParsed()
}

export const getTokenObject = (value: Token, group?: keyof Tokens) => {
  const tokens = getTokensParsed()
  return group
    ? tokens[group]?.[value]
    : tokens[Object.keys(tokens).find((cat) => tokens[cat][value]) || '']?.[value]
}

export const getToken = (value: Token, group?: keyof Tokens, useVariable = isWeb) => {
  const token = getTokenObject(value, group)
  return useVariable ? token?.variable : token?.val
}

export const getTokenValue = (value: Token | 'unset' | 'auto', group?: keyof Tokens) => {
  if (value === 'unset' || value === 'auto') return
  return getToken(value, group, false)
}

/**
 * Note: this is the same as `getTokens`
 */
export const useTokens = getTokens

export const getThemes = (): ThestralUIInternalConfig['themes'] =>
  getConfigMaybe()!.themes

export const updateConfig = (key: string, value: any) => {
  // for usage internally only
  const config = getConfigMaybe()
  if (!config || key === '__proto__' || !(key in config)) {
    return
  }
  Object.assign(config[key as keyof ThestralUIInternalConfig], value)
  prepareConfigRevision(config)
}

// searches by value name or token name
export const getFont = (name: string) => {
  const conf = getConfig()
  return (
    conf.fontsParsed[name] ??
    Object.entries(conf.fontsParsed).find(
      ([k]) =>
        (conf.fontsParsed[k]?.family as { val?: unknown } | undefined)?.['val'] === name
    )?.[1]
  )
}

type DevConfig = {
  visualizer?:
    | boolean
    | {
        key?: string
        delay?: number
      }
}

export function setupDev(conf: DevConfig) {
  if (!isProd && process.env.NODE_ENV === 'development') {
    runtime().dev = conf
  }
}

/**
 * Dynamically load an animation driver at runtime.
 * Useful for lazy loading heavier animation drivers after initial page load.
 *
 * @example
 * ```tsx
 * // import loadAnimationDriver from thestralui
 * // import createAnimations from your preferred driver (e.g. animations-reanimated)
 *
 * const driver = createAnimations({ bouncy: { type: 'spring', damping: 10 } })
 * loadAnimationDriver('spring', driver)
 * ```
 */
export function loadAnimationDriver(name: string, driver: AnimationDriver) {
  const config = getConfigMaybe()
  if (!config) {
    if (!isProd && process.env.NODE_ENV === 'development') {
      console.warn('loadAnimationDriver called before createThestralUI')
    }
    return
  }

  // Convert single driver to object format if needed
  if (config.animations && !('default' in config.animations)) {
    ;(config as any).animations = {
      default: config.animations,
    }
  }

  // Add the new driver
  if (config.animations) {
    ;(config.animations as Record<string, any>)[name] = driver
  } else {
    ;(config as any).animations = {
      default: driver,
      [name]: driver,
    }
  }
}
