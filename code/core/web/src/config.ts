import { isWeb } from '@thestralui/constants'
import { MISSING_THEME_MESSAGE } from './constants/constants'
import type {
  AnimationDriver,
  GenericThestralUISettings,
  ThestralUIInternalConfig,
  Token,
  Tokens,
  TokensParsed,
} from './types'
import { formatDiagnostic } from './helpers/formatDiagnostic'
import { prepareConfigRevision } from './helpers/grammarConfig'

const isProd = process.env.NODE_ENV === 'production'

export type StyleCompat = 'legacy' | 'react-native' | 'web'

export type RuntimeGlobals = typeof globalThis & {
  __thestraluiDevVisualizer?: boolean
  thestraluiAvoidTracking?: boolean
  ThestralUI?: typeof import('./ThestralUI').ThestralUI
  __thestraluiConfig?: ThestralUIInternalConfig
  __thestraluiEvaluationConfig?: ThestralUIInternalConfig
  __thestraluiHasWarnedGlobalFallback?: boolean
  __thestraluiPendingCheck?: boolean
}

const shared: RuntimeGlobals = globalThis

let conf: ThestralUIInternalConfig | null
let setConfigCalledByThisInstance = false

const haventCalledErrorMessage =
  !isProd && process.env.NODE_ENV === 'development'
    ? `
Haven't called createThestralUI yet. ${MISSING_THEME_MESSAGE}
`
    : `❌ Error 001`

// Bundlers can load multiple copies. Read the most recently published config
// even when this copy has already initialized its own local config.
const getConfigFromGlobalOrLocal = (): ThestralUIInternalConfig | null => {
  if (conf) return shared.__thestraluiConfig ?? conf

  if (shared.__thestraluiConfig) {
    // defer warning - if createThestralUI runs in THIS instance, it's HMR (safe)
    // if it never runs, it's a true duplicate (warn)
    if (
      !isProd &&
      process.env.NODE_ENV === 'development' &&
      shared.__thestraluiEvaluationConfig !== shared.__thestraluiConfig &&
      !shared.__thestraluiHasWarnedGlobalFallback &&
      !shared.__thestraluiPendingCheck
    ) {
      shared.__thestraluiPendingCheck = true
      setTimeout(() => {
        if (
          !setConfigCalledByThisInstance &&
          !shared.__thestraluiHasWarnedGlobalFallback
        ) {
          shared.__thestraluiHasWarnedGlobalFallback = true
          console.warn(
            `⚠️⚠️⚠️⚠️⚠️

ThestralUI: Using global config fallback. This may indicate duplicate thestralui instances (e.g., from Vite SSR bundling). This is handled automatically, but likely causes issues!

⚠️⚠️⚠️⚠️⚠️`
          )
        }
        shared.__thestraluiPendingCheck = false
      }, 500)
    }
    return shared.__thestraluiConfig
  }

  return null
}

export const getSetting = <Key extends keyof GenericThestralUISettings>(
  key: Key
): GenericThestralUISettings[Key] => {
  const config = getConfigFromGlobalOrLocal()
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!config) throw new Error(haventCalledErrorMessage)
  }
  return config!.settings[key]
}

export function getStyleCompat(): StyleCompat {
  const config = getConfigFromGlobalOrLocal()
  return config?.settings?.styleCompat || 'web'
}

export const setConfig = (next: ThestralUIInternalConfig) => {
  setConfigCalledByThisInstance = true
  const previous = conf
  const previousGlobal = shared.__thestraluiConfig
  prepareConfigRevision(next)
  if (conf !== previous || shared.__thestraluiConfig !== previousGlobal) return
  conf = next
  shared.__thestraluiConfig = next
  if (process.env.THESTRALUI_ENVIRONMENT === 'thestralui') {
    shared.__thestraluiEvaluationConfig = next
  }
}

export const setConfigFont = (name: string, font: any, fontParsed: any) => {
  const config = getConfigFromGlobalOrLocal()
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!config) throw new Error(haventCalledErrorMessage)
  }
  config!.fonts[name] = font
  config!.fontsParsed[name] = fontParsed
  prepareConfigRevision(config!)
}

export const getConfig = () => {
  const config = getConfigFromGlobalOrLocal()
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

export const getConfigMaybe = () => {
  return getConfigFromGlobalOrLocal()
}

let tokens: TokensParsed
export function setTokens(next: TokensParsed) {
  tokens = next
}

// prefer the config over the module local: a project can load two copies of this
// package, and only the one that ran createThestralUI filled its local. the config
// travels on globalThis so either copy reaches it
const getTokensParsed = (): TokensParsed =>
  getConfigFromGlobalOrLocal()?.tokensParsed ?? tokens

export const getTokens = (): TokensParsed => {
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!getConfigFromGlobalOrLocal()) throw new Error(haventCalledErrorMessage)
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
  getConfigFromGlobalOrLocal()!.themes

export const updateConfig = (key: string, value: any) => {
  // for usage internally only
  const config = getConfigFromGlobalOrLocal()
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

export let devConfig: DevConfig | undefined

export function setupDev(conf: DevConfig) {
  if (!isProd && process.env.NODE_ENV === 'development') {
    devConfig = conf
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
  const config = getConfigFromGlobalOrLocal()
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
