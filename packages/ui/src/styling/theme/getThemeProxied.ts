import { supportsDynamicColorIOS } from '../../runtime/environment'
import type { MutableRefObject } from 'react'
import { getConfig } from '../config'
import { isThemeDeoptimized } from './useThemeState'
import { getVariable } from '../createVariable'
import { getDynamicVal } from './getDynamicVal'
import { themeUpdateStateKey, type ThemeUpdateLayerInfo } from './themeUpdateState'
import type {
  ThemeParsed,
  ThemeState,
  Tokens,
  UseThemeWithStateProps,
  Variable,
  VariableVal,
  VariableValGeneric,
} from '../types/types'
import { doesRootSchemeMatchSystem } from '../../runtime/ports/doesRootSchemeMatchSystem'

const isProd = process.env.NODE_ENV === 'production'

export type ThemeProxied = {
  [Key in keyof ThemeParsed | keyof Tokens['color']]: ThemeGettable<
    Key extends keyof ThemeParsed ? ThemeParsed[Key] : Variable<any>
  >
} & {
  // fallback to other tokens
  [Key in string & {}]?: ThemeGettable<Variable<any>>
}

type ThemeGettable<Val> = Val & {
  /**
   * Tries to return an optimized value that avoids the need for re-rendering:
   * On web a CSS variable, on iOS a dynamic color, on Android it doesn't
   * optimize and returns the underyling value.
   *
   * See: https://reactnative.dev/docs/dynamiccolorios
   *
   * @param platform when "web" it will only return the dynamic value for web, avoiding the iOS dynamic value.
   * For things like SVG, gradients, or other external components that don't support it, use this option.
   */
  get: (
    platform?: 'web'
  ) =>
    | string
    | (Val extends Variable<infer X>
        ? X extends VariableValGeneric
          ? any
          : Exclude<X, Variable>
        : Val extends VariableVal
          ? string | number
          : unknown)
}

// Variable access may be deferred beyond a sibling's render. Cache by
// reader, never by palette alone, and capture that reader in its accessors.
const readers = new WeakMap<
  object,
  {
    palette: ThemeParsed
    proxy: ThemeProxied
    name: string
    rootScheme: ThemeState['rootScheme']
    inverses: ThemeState['inverses']
    deopt: UseThemeWithStateProps['deopt']
    untracked: boolean
  }
>()
const emptyObject = {}

export function getThemeProxied(
  // underscore to prevent accidental usage below
  _props: UseThemeWithStateProps,
  _state: ThemeState | null,
  _keys: MutableRefObject<Set<string> | null>,
  _schemeKeys?: MutableRefObject<Set<string> | null>,
  optimizeForFirstRender = false
): ThemeProxied {
  if (!_state?.theme) {
    return emptyObject
  }

  const curDeopt = _props.deopt || isThemeDeoptimized(_state)
  const cached = readers.get(_keys)
  if (
    cached &&
    cached.palette === _state.theme &&
    cached.name === _state.name &&
    cached.rootScheme === _state.rootScheme &&
    cached.inverses === _state.inverses &&
    cached.deopt === curDeopt &&
    cached.untracked === optimizeForFirstRender
  ) {
    return cached.proxy
  }
  const curKeys = _keys
  const curSchemeKeys = _schemeKeys
  const curDebug = _props.debug
  const curName = _state.name
  const curScheme = _state.scheme
  const curRootScheme = _state.rootScheme
  const curInverses = _state.inverses
  const curLayer: ThemeUpdateLayerInfo | undefined = (_state.theme as any)[
    themeUpdateStateKey
  ]

  function track(key: string, schemeOptimized = false) {
    if (!curKeys) return
    if (!curKeys.current) {
      curKeys.current = new Set()
    }
    curKeys.current.add(key)

    // track scheme-optimized keys separately so we know if a scheme-only
    // change can skip re-render (when all accessed keys use DynamicColorIOS)
    if (process.env.THESTRALUI_TARGET === 'native' && schemeOptimized && curSchemeKeys) {
      if (!curSchemeKeys.current) {
        curSchemeKeys.current = new Set()
      }
      curSchemeKeys.current.add(key)
    }

    if (!isProd && process.env.NODE_ENV === 'development' && curDebug) {
      console.info(
        ` 🎨 useTheme() tracking key: ${key} schemeOptimized=${schemeOptimized}`
      )
    }
  }

  const config =
    (_state as ThemeState & { config?: ReturnType<typeof getConfig> }).config ??
    getConfig()

  const wrap = (key: string, value: Variable) => {
    const get = (platform?: 'web') => {
      if (process.env.THESTRALUI_TARGET === 'native' && typeof value.val !== 'string') {
        if (!optimizeForFirstRender) track(key)
        return value.val
      }
      const outVal = getVariable(value)
      const name = curName
      const scheme = curScheme

      if (process.env.THESTRALUI_TARGET === 'native') {
        // ios can avoid re-rendering for scheme changes (light↔dark) when using DynamicColorIOS.
        // DynamicColorIOS always resolves by the OS appearance, so this is only correct for a
        // subtree that follows the OS scheme. it does NOT work when a <Theme> forces a scheme
        // away from the OS/root — at any depth. `inverses` counts scheme flips from the root, so
        // `inverses === 0` is exactly "this subtree still follows the OS". isInverse alone was
        // wrong: a sub-theme keeping its parent's forced scheme (dark_blue under a forced dark,
        // light root) has isInverse=false yet must NOT optimize, or iOS would pick the OS-scheme
        // value (light) instead of the forced dark value.
        const fastSchemeChange = config.settings.fastSchemeChange
        const rootMatchesSystem = doesRootSchemeMatchSystem(curRootScheme)
        const shouldOptimize =
          scheme &&
          platform !== 'web' &&
          supportsDynamicColorIOS &&
          !curDeopt &&
          !curInverses &&
          fastSchemeChange &&
          rootMatchesSystem

        if (!isProd && process.env.NODE_ENV === 'development' && curDebug === 'verbose') {
          console.info(
            ` 🎨 useTheme().get(${key}) theme=${name} scheme=${scheme}`,
            `\n   shouldOptimize=${shouldOptimize} (dynamicColorIOS=${supportsDynamicColorIOS} deopt=${curDeopt} inverses=${curInverses} fastScheme=${fastSchemeChange} rootMatch=${rootMatchesSystem})`
          )
        }

        // a ThemeUpdate layer overrides this key: the config.themes
        // pair below would bypass it. use the layer's literal light/dark
        // pair when it has one, otherwise deopt to normal tracking
        const inlineLayer = curLayer
        const inlineOverridden = !!inlineLayer?.overridden.has(key)

        if (shouldOptimize && inlineOverridden) {
          const pair = inlineLayer!.pairs[key]
          if (pair) {
            if (!optimizeForFirstRender) {
              track(key, true)
            }
            return getDynamicVal({
              scheme,
              val: String(pair[scheme]),
              oppositeVal: String(pair[scheme === 'dark' ? 'light' : 'dark']),
            })
          }
          // referenced values have no precomputed pair: fall through to
          // the tracked path below
        }

        if (shouldOptimize && !inlineOverridden) {
          const oppositeScheme = scheme === 'dark' ? 'light' : 'dark'
          const oppositeName = name.replace(/^(light|dark)(?=_|$)/, oppositeScheme)
          if (
            name === oppositeName ||
            typeof config.themes[oppositeName]?.[key]?.val !== 'string'
          ) {
            if (!optimizeForFirstRender) track(key)
            return outVal
          }
          const color = getVariable(config.themes[name]?.[key])
          const oppositeColor = getVariable(config.themes[oppositeName]?.[key])

          if (
            !isProd &&
            process.env.NODE_ENV === 'development' &&
            curDebug === 'verbose'
          ) {
            console.info(
              ` 🎨 useTheme().get(${key}) using DynamicColorIOS`,
              `\n   color=${color} oppositeColor=${oppositeColor}`
            )
          }

          const dynamicVal = getDynamicVal({
            scheme,
            val: color,
            oppositeVal: oppositeColor,
          })

          if (!optimizeForFirstRender) {
            // track as scheme-optimized - can skip re-render for scheme changes
            track(key, true)
          }

          return dynamicVal
        }

        if (!isProd && process.env.NODE_ENV === 'development' && curDebug) {
          console.info(
            ` 🎨 useTheme().get(${key}) tracking key (not optimizing)`,
            `\n   platform=${platform} dynamicColorIOS=${supportsDynamicColorIOS} deopt=${curDeopt} fastScheme=${fastSchemeChange}`
          )
        }

        if (!optimizeForFirstRender) {
          track(key, false)
        }
      }

      return outVal
    }

    return optimizeForFirstRender
      ? {
          ...value,
          val: value.val,
          get,
        }
      : {
          ...value,
          get val() {
            // Reading the raw value always tracks the key, regardless of scheme.
            track(key, false)
            return value.val
          },
          get,
        }
  }
  const palette = _state.theme
  const proxied =
    process.env.THESTRALUI_TARGET === 'native'
      ? lazyTheme(palette, wrap)
      : Object.fromEntries(
          Object.entries(palette).map(([key, value]) => [key, wrap(key, value)])
        )

  readers.set(_keys, {
    palette: _state.theme,
    proxy: proxied,
    name: curName,
    rootScheme: curRootScheme,
    inverses: curInverses,
    deopt: curDeopt,
    untracked: optimizeForFirstRender,
  })

  return proxied
}

// A screen normally reads only a few tokens. Cache wrappers on the reader,
// never on the shared (possibly frozen) palette. Spreading a theme still
// visits every enumerable token, while Object.keys reads no token values.
function lazyTheme(
  palette: ThemeParsed,
  wrap: (key: string, value: Variable) => ThemeGettable<Variable>
): ThemeProxied {
  const isToken = (key: string | symbol): key is string =>
    typeof key === 'string' && Object.prototype.propertyIsEnumerable.call(palette, key)
  const read = (target: ThemeProxied, key: string | symbol) => {
    if (Object.hasOwn(target, key) || !isToken(key)) return Reflect.get(target, key)
    const token = wrap(key, palette[key])
    Object.defineProperty(target, key, {
      configurable: true,
      enumerable: true,
      writable: true,
      value: token,
    })
    return token
  }
  return new Proxy(
    {},
    {
      get: read,
      has: (target, key) => isToken(key) || key in target,
      ownKeys: () => Object.keys(palette),
      preventExtensions(target) {
        // A sealed proxy can only enumerate keys already present on its target.
        for (const key of Object.keys(palette)) read(target, key)
        return Reflect.preventExtensions(target)
      },
      getOwnPropertyDescriptor(target, key) {
        return (
          Object.getOwnPropertyDescriptor(target, key) ??
          (isToken(key)
            ? { configurable: true, enumerable: true, get: () => read(target, key) }
            : undefined)
        )
      },
    }
  )
}
