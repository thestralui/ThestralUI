import {
  supportsDynamicColorIOS,
  useIsomorphicLayoutEffect,
} from '../../runtime/environment'
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useReducer,
  useRef,
  type MutableRefObject,
  type CSSProperties,
  type ReactElement,
} from 'react'
import { getThemeScheme as getScheme } from '@thestralui/core/theme/themeClassNames'
import { themeUpdateStateKey, type ThemeUpdateLayerInfo } from './themeUpdateState'
import { getConfig } from '../config'
import { htmlTemplates } from '../html/htmlHosts'
import { runtimeState } from '../../runtime/runtime'
import { getThemeConfigContext } from '../ThemeConfigContext'
import { MISSING_THEME_MESSAGE } from '../../runtime/constants'
import type {
  ThestralUIInternalConfig,
  ThemeParsed,
  ThemeScope,
  ThemeState,
  UseThemeWithStateProps,
} from '../types/types'
import { getAuthoredThemeScheme } from './themes'
import { resolveThemeName } from './resolveThemeName'
import {
  updateNativeStyleScope,
  removeNativeStyleScope,
} from '../../runtime/ports/nativeStyleEngine'

import { themeRegistry, subscribeTheme, scheduleUpdate } from './themeRegistry'

export { forceUpdateThemes } from './themeRegistry'

const isProd = process.env.NODE_ENV === 'production'

type ID = string

type RuntimeSnapshot = ThemeState & { deopt?: boolean; config?: ThestralUIInternalConfig }
export const isThemeDeoptimized = (state?: ThemeState) =>
  !!(state as RuntimeSnapshot | undefined)?.deopt

export const ThemeStateContext = createContext<ID | ThemeScope | ThemeState>('')

// Context creation is inert. Only a render selects the instance shared by
// providers and consumers from different dependency graphs.
export function getThemeStateContext() {
  return (runtimeState().themeContext ??= ThemeStateContext) as typeof ThemeStateContext
}

// Compiled native hosts have no theme subscription. When React renders new
// children concurrently, they need the rendering tree's own palette.
export const NativeRenderTheme = createContext<{ snapshot?: ThemeState } | null>(null)

type WebThemeScope = ThemeScope & {
  subscribe?: (notify: () => void) => () => void
}

// A render may never connect its effects. Its children can read the scope through
// context without giving the module ownership of a hidden or abandoned tree.
export function getThemeProviderScope(
  value: ID | ThemeState | ThemeScope
): WebThemeScope | undefined {
  if (typeof value === 'string') return themeRegistry().providerScopes.get(value)
  return 'current' in value ? value : themeRegistry().snapshots.get(value)
}

export function getThemeDebugProps(
  themeState: ThemeState,
  props: UseThemeWithStateProps
) {
  const parent = themeState.parentId
    ? themeRegistry().providerScopes.get(themeState.parentId)?.current
    : undefined
  const templates: Record<
    'code' | 'div',
    ReactElement<{ style?: CSSProperties }>
  > = htmlTemplates
  return {
    templates,
    id: themeState.id,
    disabled: 'disable-child-theme' in props && !!props['disable-child-theme'],
    snapshot: {
      name: themeState.name,
      'color-1': themeState.theme['color-1']?.val,
      parentId: themeState.parentId,
      isNew: themeState.isNew,
      themeProps: { name: props.name },
      parentState: { name: parent?.name, isNew: parent?.isNew },
    },
  }
}

const getThemeBaseName = (name: string) => name.replace(/^(light|dark)_/, '')

const incReducer = (c: number): number => c + 1

export const useThemeState = (
  props: UseThemeWithStateProps,
  isRoot = false,
  keys: MutableRefObject<Set<string> | null>,
  schemeKeys?: MutableRefObject<Set<string> | null>,
  cascadeOnChange = false,
  optimizeForFirstRender = false
): ThemeState => {
  'use no memo'

  const { disable } = props
  const scopedConfig = useContext(getThemeConfigContext())
  const config = scopedConfig ?? (isRoot && props.passThrough ? undefined : getConfig())
  const outerScope = useContext(getThemeStateContext())
  const parentScope = isRoot ? '' : outerScope
  const parentId = typeof parentScope === 'string' ? parentScope : parentScope.id

  if (!parentId && !isRoot) {
    throw new Error(
      !isProd && process.env.NODE_ENV === 'development'
        ? `${MISSING_THEME_MESSAGE}\n\nLooked for theme${props.name ? ` "${props.name}"` : ''}, but no parent theme context was found (parentId: ${parentId}).`
        : MISSING_THEME_MESSAGE
    )
  }

  const id = useId()
  // Theme names can contain the same characters as modifiers. Keep each
  // string boundary explicit without serializing a new array for every host.
  const outer = props._outerTheme || ''
  const name = props.name || ''
  const propsKey = `${props.deopt ? '!' : ''}${props.passThrough ? '/' : ''}${props.forceClassName ? '+' : ''}${outer.length}:${outer}${name.length}:${name}${props._themeUpdate?.key || ''}`

  const providesTheme = !disable && (cascadeOnChange || !!props.name)
  const ref = useRef<ThemeStateRef>(null as any)
  const r = (ref.current ||= {
    id,
    optimizeForFirstRender,
    checkedAt: themeRegistry().revision,
  } as ThemeStateRef)
  // A suspended provider still has a live subscription. Shadow its render
  // inputs until commit so notifications continue to use the visible tree.
  // Only own properties are copied back, leaving subscription lifetime alone.
  const draft: ThemeStateRef =
    r.lastSnap && (r.providesTheme || providesTheme) ? Object.create(r) : r
  draft.props = props
  draft.propsKey = propsKey
  draft.isRoot = isRoot
  draft.keys = keys
  if (process.env.THESTRALUI_TARGET === 'native') draft.schemeKeys = schemeKeys
  if (draft.parentId !== parentId || draft.config !== config) draft.state = undefined
  draft.config = config
  draft.parentId = parentId
  draft.parentScope = parentScope
  draft.providesTheme = providesTheme

  // Finish the render snapshot before passing the draft to commit effects.
  // A disconnected scope retains its previous palette until it reconnects.
  const deferred = !disable && r.disconnected && r.lastSnap
  if (deferred) draft.deferred = true
  const rendered = disable || deferred ? undefined : getSnapshotImpl(draft)
  if (rendered) draft.lastSnap = rendered

  const [, forceUpdate] = useReducer(incReducer, 0)
  useEffect(() => {
    if (disable) return
    r.disconnected = false

    if (r.unsubscribe && r.subscribedTo !== r.parentId) {
      r.unsubscribe()
    }

    if (providesTheme && r.scope) themeRegistry().providerScopes.set(id, r.scope)

    if (process.env.THESTRALUI_TARGET === 'native' && !cascadeOnChange && props.name) {
      const scope = r.lastSnap!
      updateNativeStyleScope(id, scope.name, scope.theme)
    }

    const nameKey = props.name && propsKey
    if (!cascadeOnChange && r.committedName !== nameKey) {
      // A named host keeps its scope id between themes. Notify its subscribed
      // descendants even when their React elements were reused by the caller.
      if (r.committedName && props.name) scheduleUpdate(id)
      if (!props.name) {
        themeRegistry().providerScopes.delete(id)
        if (process.env.THESTRALUI_TARGET === 'native') removeNativeStyleScope(id)
      }
      r.committedName = nameKey
    }

    if (shouldSubscribeToTheme(r, cascadeOnChange)) {
      if (!r.unsubscribe) {
        const pid = r.parentId
        const sid = r.id
        const notify = (forced?: boolean) => {
          const next = getSnapshotImpl(r, forced ? 'force' : true)
          if (next !== r.lastSnap) {
            r.lastSnap = next
            if (
              process.env.THESTRALUI_TARGET === 'native' &&
              !forced &&
              r.props.nativeUpdate?.(next)
            ) {
              return
            }
            forceUpdate()
          }
        }
        const unsubscribe = subscribeTheme(pid, sid, notify)
        r.subscribedTo = pid
        r.unsubscribe = () => {
          unsubscribe()
          r.unsubscribe = undefined
        }
        // A pre-rendered or disconnected scope may miss a published palette.
        if (r.deferred || r.checkedAt !== themeRegistry().revision) {
          const previous = r.lastSnap
          notify(true)
          // Descendant effects reconnect first and may have read the old palette.
          if (providesTheme && previous?.theme !== r.lastSnap?.theme) {
            const store = themeRegistry()
            store.notify(new Set(store.listenersByParent[id]), true)
          }
        }
      }
    } else if (r.unsubscribe) {
      r.unsubscribe?.()
    }

    r.checkedAt = themeRegistry().revision
    r.deferred = false
  })

  useEffect(() => {
    if (disable) return
    const instance = ref.current
    return () => cleanupThemeState(instance)
  }, [disable])

  // Publish only committed renders. Keeping the context object stable allows
  // consumers that read no theme keys to skip palette changes.
  useInsertionEffect(() => {
    if (draft !== r) Object.assign(r, draft)
    if (providesTheme && rendered && r.scope) {
      r.scope.current = rendered
      r.scope.layer = props._themeUpdate
    }
  })

  useIsomorphicLayoutEffect(() => {
    if (!cascadeOnChange || disable) return
    if (
      r.committedKey !== undefined &&
      (r.committedKey !== propsKey || r.committedConfig !== config)
    )
      scheduleUpdate(id)
    r.committedKey = propsKey
    r.committedConfig = config
  }, [cascadeOnChange, disable, id, r, propsKey, config])

  if (disable) {
    return (
      getThemeProviderScope(parentScope)?.current || {
        id: '',
        name: 'light',
        theme: config?.themes.light ?? {},
      }
    )
  }

  return rendered ?? r.lastSnap!
}

type SnapshotRef = {
  config?: ThestralUIInternalConfig
  committedConfig?: ThestralUIInternalConfig
  scope?: ThemeScope
  providesTheme: boolean
  parentScope: ID | ThemeScope | ThemeState
  state?: ThemeState
  parentTheme?: ThemeParsed
  committedKey?: string
  id: string
  parentId: string
  props: UseThemeWithStateProps & { _needsStyleUpdate?: () => boolean }
  propsKey: string
  isRoot: boolean
  keys: MutableRefObject<Set<string> | null>
  schemeKeys?: MutableRefObject<Set<string> | null>
  optimizeForFirstRender: boolean
}

type ThemeStateRef = SnapshotRef & {
  disconnected?: boolean
  deferred?: boolean
  committedName?: UseThemeWithStateProps['name']
  unsubscribe?: () => void
  subscribedTo?: string
  checkedAt: number
  lastSnap?: ThemeState
}

const shouldSubscribeToTheme = (r: ThemeStateRef, cascadeOnChange: boolean): boolean =>
  Boolean(
    r.optimizeForFirstRender ||
    r.isRoot ||
    cascadeOnChange ||
    hasThemeUpdatingProps(r.props) ||
    r.keys.current?.size ||
    r.props.needsUpdate ||
    r.props._needsStyleUpdate?.()
  )

function cleanupThemeState(r: ThemeStateRef) {
  if (process.env.THESTRALUI_TARGET === 'native' && r.committedName) {
    removeNativeStyleScope(r.id)
  }
  r.unsubscribe?.()
  r.disconnected = true
  r.checkedAt = themeRegistry().revision
  themeRegistry().providerScopes.delete(r.id)
}

const getSnapshotImpl = (r: SnapshotRef, pendingUpdate?: true | 'force'): ThemeState => {
  const { id, parentId, props, propsKey, isRoot, keys, optimizeForFirstRender } = r
  const schemeKeys = process.env.THESTRALUI_TARGET === 'native' ? r.schemeKeys : undefined
  // useId values repeat across server renders; each hook owns its snapshot.
  let local = r.state
  const parentState = getThemeProviderScope(r.parentScope)?.current
  const deopt = !!props.deopt || isThemeDeoptimized(parentState)

  if (local && !pendingUpdate) {
    if (
      parentState &&
      isThemeDeoptimized(local) === deopt &&
      r.parentTheme === parentState.theme &&
      local.parentName === parentState.name &&
      local.rootScheme === parentState.rootScheme &&
      (local as any)._parentSchemeAuthored === parentState.schemeAuthored &&
      (local as any)._propsKey === propsKey
    ) {
      return local
    }
  }

  const isSchemeOnlyChange =
    !optimizeForFirstRender &&
    process.env.THESTRALUI_TARGET === 'native' &&
    supportsDynamicColorIOS &&
    local &&
    parentState &&
    !deopt &&
    r.config?.settings.fastSchemeChange &&
    local.scheme !== parentState.scheme &&
    getThemeBaseName(local.name) === getThemeBaseName(parentState.name)

  const canSkipForSchemeChange = Boolean(
    isSchemeOnlyChange &&
    keys.current?.size &&
    schemeKeys?.current?.size === keys.current.size
  )

  // forceClassName renders its resolved name as classes, so a nameless one that
  // mirrors its parent still has to re-render when the parent's scheme flips
  const needsUpdate =
    !props.passThrough &&
    (optimizeForFirstRender ||
      isRoot ||
      props.forceClassName ||
      props.name === 'light' ||
      props.name === 'dark' ||
      props.name === null ||
      r.committedKey === undefined ||
      (!canSkipForSchemeChange && (!!keys.current?.size || props._needsStyleUpdate?.())))

  // Public subscription decisions must run even when another reason to
  // render (tracked keys, an authored name, or first-render mode) is present.
  // Style listeners are additive and forced refreshes always reconnect.
  const requested = pendingUpdate === true ? props.needsUpdate?.() : undefined
  const [rerender, nextRaw] = getNextState(
    r,
    parentState,
    requested ?? needsUpdate,
    pendingUpdate
  )

  let next = nextRaw
  if (props._themeUpdate && nextRaw?.theme) {
    const parentTheme = parentState?.theme || nextRaw.theme
    const merged = props._themeUpdate.getTheme(
      parentTheme,
      nextRaw.name,
      r.config ?? getConfig()
    )
    if (merged !== nextRaw.theme) {
      next = { ...nextRaw, theme: merged as ThemeParsed }
    }
  }

  // A new inline layer can have a different identity but unchanged values
  // for this reader. Keep the subscription snapshot current in that case.
  const unchangedRead =
    pendingUpdate === true &&
    local &&
    !optimizeForFirstRender &&
    !r.providesTheme &&
    !props.needsUpdate &&
    !props._needsStyleUpdate &&
    keys.current?.size &&
    local.name === next.name &&
    local.scheme === next.scheme &&
    isThemeDeoptimized(local) === deopt &&
    (next.theme?.[themeUpdateStateKey] || local.theme?.[themeUpdateStateKey]) &&
    Array.from(keys.current).every(
      (key) =>
        Object.is(local!.theme[key]?.val, next.theme[key]?.val) &&
        !schemeKeys?.current?.has(key)
    )

  // The previous provider snapshot may still be visible through scope.current.
  // Publish a fresh object even when only its parent or layer changed.
  if (
    !local ||
    (rerender && requested !== false && !unchangedRead) ||
    (!pendingUpdate && r.scope?.current === local)
  ) {
    local = { ...next }
    r.state = local
  } else if (next !== local) {
    Object.assign(local, next)
  }
  if (nextRaw === parentState && !props.passThrough) local.isNew = false
  ;(local as RuntimeSnapshot).deopt = deopt
  ;(local as RuntimeSnapshot).config = r.config
  local.id = id
  local.parentId = parentId
  r.parentTheme = parentState?.theme
  local.parentName = parentState?.name
  // scheme intent can change while the resolved name stays the same.
  ;(local as any)._parentSchemeAuthored = parentState?.schemeAuthored
  ;(local as any)._propsKey = propsKey
  local.parentScope = r.parentScope
  if (r.providesTheme) {
    const scope: WebThemeScope = (r.scope ||= { id, current: local })
    if (process.env.THESTRALUI_TARGET === 'web') {
      scope.subscribe ??= (notify) =>
        subscribeTheme(id, 'style-' + themeRegistry().nextSubscriber++, notify)
    }
    if (pendingUpdate || scope.current === local) {
      scope.current = local
      scope.layer = props._themeUpdate
    }
    themeRegistry().snapshots.set(local, scope)
  }
  local.rootScheme = isRoot ? local.scheme : parentState?.rootScheme

  return local
}

const getNextState = (
  r: SnapshotRef,
  parentState: ThemeState | undefined,
  needsUpdate: boolean | undefined,
  pendingUpdate: boolean | 'force' | undefined
): [boolean, ThemeState] => {
  const { props, isRoot, id, state: lastState } = r
  // passThrough adds no theme of its own, so it mirrors the parent's current
  // state. preferring lastState froze it, and every descendant, on its first theme
  if (props.passThrough) {
    return [false, parentState || lastState || ({ name: '' } as any)]
  }

  const themes = (r.config ?? getConfig()).themes

  const outer = props._outerTheme
  const outerName =
    outer && getNewThemeName(parentState?.name, { name: outer }, true, themes)
  // explicit schemes pin even when resolution reuses the parent's theme name.
  const authoredName = props.name
  const name =
    authoredName &&
    getNewThemeName(
      outerName || parentState?.name,
      props,
      pendingUpdate === 'force' || !!needsUpdate,
      themes
    )
  const parentSchemeAuthored = !!parentState?.schemeAuthored
  const schemeAuthored = isRoot
    ? !!props.forceClassName
    : parentSchemeAuthored ||
      !!(authoredName && getScheme(authoredName) && authoredName in themes) ||
      !!(outer && getScheme(outer) && outer in themes)
  const resolvedName = name || outerName || parentState?.name
  const sameAsLast =
    lastState &&
    lastState.name === resolvedName &&
    !!lastState.schemeAuthored === schemeAuthored

  const shouldRerender = Boolean(
    pendingUpdate === 'force' ||
    (needsUpdate &&
      (pendingUpdate ||
        lastState?.name !== parentState?.name ||
        !!lastState?.schemeAuthored !== schemeAuthored))
  )

  // A portal can republish its outer scope followed by the very same
  // palette from its named wrapper. Do not wake a reader twice for it.
  if (
    pendingUpdate === true &&
    sameAsLast &&
    parentState &&
    resolvedName === parentState.name &&
    isThemeDeoptimized(lastState) === isThemeDeoptimized(parentState) &&
    lastState.theme === parentState.theme &&
    lastState.rootScheme === parentState.rootScheme &&
    (process.env.THESTRALUI_TARGET === 'web' ||
      lastState.inverses === parentState.inverses) &&
    !props._themeUpdate
  ) {
    return [false, lastState]
  }
  if (
    parentState &&
    resolvedName === parentState.name &&
    schemeAuthored === parentSchemeAuthored
  ) {
    return [shouldRerender, parentState]
  }

  if (!resolvedName) {
    const first = Object.keys(themes)[0] ?? 'light'
    const next = lastState ??
      parentState ?? {
        id,
        name: first,
        theme: themes[first] ?? {},
      }

    return [shouldRerender, (shouldRerender && parentState) || next]
  }

  // a same-name pin still introduces its own scope.
  const scheme = getAuthoredThemeScheme(themes[resolvedName]) || getScheme(resolvedName)
  const parentInverses = parentState?.inverses ?? 0
  const isInverse = Boolean(parentState && scheme !== parentState.scheme)
  const inverses = parentInverses + (isInverse ? 1 : 0)

  const nextState: ThemeState = {
    id,
    name: resolvedName,
    theme:
      parentState && resolvedName === parentState.name
        ? parentState.theme
        : parentState && resolvedName.startsWith(parentState.name + '_')
          ? inheritThemeOverrides(
              themes[resolvedName],
              themes[parentState.name],
              parentState.theme
            )
          : themes[resolvedName],
    scheme,
    inverses,
    isInverse,
    schemeAuthored,
    isNew: true,
  }

  return [pendingUpdate === 'force' || !sameAsLast, nextState]
}

// Config expansion copies each inherited variable by reference. A distinct
// variable belongs to the subtheme and must win over an outer inline value.
function inheritThemeOverrides(
  theme: ThemeParsed,
  base: ThemeParsed,
  parent: ThemeParsed
) {
  const layer = (parent as Record<string, unknown>)[themeUpdateStateKey] as
    | ThemeUpdateLayerInfo
    | undefined
  if (!layer || !base) return theme

  let result: ThemeParsed | undefined
  const overridden = new Set<string>()
  for (const key of layer.overridden) {
    if (theme[key] !== base[key]) continue
    result ||= { ...theme }
    result[key] = parent[key]
    overridden.add(key)
  }
  if (!result) return theme
  Object.defineProperty(result, themeUpdateStateKey, {
    value: { ...layer, key: '', overridden },
  })
  return result
}

export function getNewThemeName(
  parentName = '',
  props: UseThemeWithStateProps,
  forceUpdate = false,
  themes: ThestralUIInternalConfig['themes'] = getConfig().themes
): string | null {
  const { name } = props

  const store = themeRegistry()
  const cache = store.themeNameCache
  if (themes !== store.palette) {
    cache.clear()
    store.palette = themes
  }
  const cacheKey = `${parentName}|${name || ''}|${forceUpdate ? 1 : 0}`
  const cached = cache.get(cacheKey)
  if (cached !== undefined) return cached

  const result = resolveThemeName(parentName, name ?? undefined, themes, forceUpdate)
  if (cache.size >= 10_000) cache.clear()
  cache.set(cacheKey, result)
  return result
}

export const getThemeNameCacheSize = () => themeRegistry().themeNameCache.size

const hasThemeUpdatingProps = (props: UseThemeWithStateProps) =>
  'name' in props || 'forceClassName' in props || '_themeUpdate' in props
