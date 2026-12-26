'use client'

import { useTypographyOptions } from './typographyOptions'
import { composeRefs, setRef } from '@thestralui/compose-refs'
import {
  getPlatformDriver,
  isAndroid as platformIsAndroid,
  isClient,
  isNativeDesktop,
  isServer,
  supportsDynamicColorIOS,
  useIsomorphicLayoutEffect,
} from '@thestralui/constants'
import { composeEventHandlers } from '@thestralui/helpers'
import { isEqualShallow } from '@thestralui/is-equal-shallow'
import React, { ReactElement, ReactNode, useMemo } from 'react'
import { devConfig, getConfig, type RuntimeGlobals } from './config'
import { isDevTools } from './constants/isDevTools'
import { ComponentContext } from './contexts/ComponentContext'
import { GroupContext } from './contexts/GroupContext'
import { didGetVariableValue, setDidGetVariableValue } from './createVariable'
import { defaultComponentStateMounted } from './defaultComponentState'
import { getWebEvents, useEvents, wrapWithGestureDetector } from './eventHandling'
import { componentDisplayName } from './helpers/componentDisplayName'
import { observeClippedText } from './helpers/clippedText'
import { containsAction, getPressLabel } from './helpers/getPressLabel'
import { getSplitStyles } from './helpers/getSplitStyles'
import { fitNativeBorder, needsNativeRadiusLayout } from './helpers/nativeRadii'
import { webPressKeys } from './helpers/webPressKeys'
import { applyNativePressTarget } from './helpers/pressTarget'
import { isThestralUIElement } from './helpers/isThestralUIElement'
import { NativeTextBinding } from './helpers/NativeTextBinding'
import { getConfigRevisionState } from './helpers/grammarConfig'
import { getStyleStaticConfig, type StyleStaticConfig } from './helpers/styleStaticConfig'
import {
  getNativeStyleEngine,
  queueNativeViewState,
  supersedeNativeViewStates,
  updateNativeStyleLink,
} from './helpers/nativeStyleEngine'
import { getThemeProxied } from './hooks/getThemeProxied'
import { log } from './helpers/log'
import { type GenericProps, mergeComponentProps } from './helpers/mergeProps'
import { mergeRenderElementProps } from './helpers/mergeRenderElementProps'
import { getMedia } from './helpers/mediaState'
import { usePointerEvents } from './helpers/pointerEvents'
import { extractPseudoState } from './helpers/extractPseudoState'
import { subscribeToSafeArea } from './helpers/resolveSafeAreaVariable'
import { setElementProps } from './helpers/setElementProps'
import {
  subscribeToContextGroup,
  useGroupSetRevision,
} from './helpers/subscribeToContextGroup'
import { getStyleTags } from './helpers/wrapStyleTags'
import { getReducedMotion } from './hooks/useReducedMotion'
import { useComponentState } from './hooks/useComponentState'
import { useInsideNativeMenu } from './hooks/useNativePressSemantics'
import { useSplitStyles } from './hooks/useSplitStyles'
import { setMediaShouldUpdate } from './hooks/useMedia'
import { useMedia } from './hooks/useMediaSubscription'
import { useThemeWithState } from './hooks/useTheme'
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents'
import { hooks } from './setupHooks'
import type {
  AllGroupContexts,
  AnimationDriverLike,
  ComponentGroupEmitter,
  DebugProp,
  GroupStateListener,
  LayoutEvent,
  PseudoGroupState,
  SingleGroupContext,
  StaticConfig,
  ThestralUIComponent,
  ThestralUIComponentState,
  ThestralUIComponentStateRef,
  ThestralUIElement,
  ThestralUIInternalConfig,
  TextProps,
  UseAnimationHook,
  UseAnimationProps,
  UseStyleEmitter,
  UseThemeWithStateProps,
} from './types'
import { Slot } from './views/Slot'
import {
  getThemeProviderScope,
  isThemeDeoptimized,
  ThemeStateContext,
} from './hooks/useThemeState'
import { doesRootSchemeMatchSystem } from './hooks/doesRootSchemeMatchSystem'
import { ThemeDebug } from './views/ThemeDebug'
import { themeClassName, getThemedChildren } from './views/Theme'
import type { ViewProps } from './views/View'

// Browser platform previews do not attach Android native responders.
const isAndroid = process.env.THESTRALUI_TARGET !== 'web' && platformIsAndroid

// cache production mode for node; retain inline checks for client dead-code removal.
const isWeb = process.env.THESTRALUI_TARGET !== 'native'
const isProd = process.env.NODE_ENV === 'production'

/**
 * All things that need one-time setup after createThestralUI is called
 */
let time: any

let debugKeyListeners: Set<Function> | undefined
let startVisualizer: Function | undefined
let inspectorVisible = false

type ComponentSetState = React.Dispatch<React.SetStateAction<ThestralUIComponentState>>

const releasedPress = { press: false, pressIn: false }

const componentSetStates = new Set<ComponentSetState>()
const webPressOwners = new WeakMap<ComponentSetState, ThestralUIComponentStateRef>()
const avoidReRenderKeys = new Set([
  'hover',
  'press',
  'pressIn',
  'group',
  'focus',
  'focusWithin',
  'media',
])

const groupPseudoKeys = [
  'disabled',
  'hover',
  'press',
  'pressIn',
  'focus',
  'focusVisible',
  'focusWithin',
] as const satisfies readonly (keyof PseudoGroupState)[]

if (process.env.THESTRALUI_TARGET !== 'native' && typeof window !== 'undefined') {
  const cancelPresses = (event: Event) => {
    // Touch release also clears hover from compatibility mouse events.
    const touch = event.type !== 'mouseup'
    componentSetStates.forEach((setState) => {
      const press = webPressOwners.get(setState)?.webPress
      press?.cancel?.(event)
      if (press?.active) return
      componentSetStates.delete(setState)
      setState((previous) =>
        previous.press || previous.pressIn || (touch && previous.hover)
          ? {
              ...previous,
              ...releasedPress,
              hover: touch ? false : previous.hover,
            }
          : previous
      )
    })
  }
  for (const type of ['mouseup', 'touchend', 'touchcancel', 'blur']) {
    addEventListener(type, cancelPresses)
  }

  // hold option to see debug visualization
  if (!isProd && process.env.NODE_ENV === 'development') {
    startVisualizer = () => {
      const devVisualizerConfig = devConfig?.visualizer

      if (
        devVisualizerConfig &&
        !(globalThis as RuntimeGlobals).__thestraluiDevVisualizer
      ) {
        ;(globalThis as RuntimeGlobals).__thestraluiDevVisualizer = true

        debugKeyListeners = new Set()
        let tm: ReturnType<typeof setTimeout> | undefined
        let resizeListener: (() => void) | null = null
        const options = {
          key: 'Alt',
          delay: 800,
          ...(typeof devVisualizerConfig === 'object' ? devVisualizerConfig : {}),
        }

        function show(val: boolean) {
          clearTimeout(tm)
          inspectorVisible = val
          debugKeyListeners?.forEach((l) => l(val))

          // Remove resize listener when hiding
          if (!val && resizeListener) {
            window.removeEventListener('resize', resizeListener)
            resizeListener = null
          }
        }

        function cancelShow() {
          clearTimeout(tm)
          if (resizeListener) {
            window.removeEventListener('resize', resizeListener)
            resizeListener = null
          }
        }

        window.addEventListener('blur', () => {
          show(false)
        })

        window.addEventListener('keydown', ({ key, metaKey, defaultPrevented }) => {
          clearTimeout(tm) // always clear so we dont trigger on chords
          if (defaultPrevented) return
          if (metaKey) return
          if (key === options.key) {
            // Add resize listener immediately when Alt is pressed
            if (!resizeListener) {
              resizeListener = () => cancelShow()
              window.addEventListener('resize', resizeListener)
            }
            tm = setTimeout(() => {
              show(true)
            }, options.delay)
          }
        })

        window.addEventListener('keyup', ({ defaultPrevented }) => {
          if (defaultPrevented) return
          cancelShow()
          // any key can clear it
          if (inspectorVisible) {
            show(false)
          }
        })
      }
    }
  }
}

/**
 * Only on native do we need the actual underlying View/Text
 * On the web we avoid react-native dep altogether.
 */
let baseViews: ReturnType<NonNullable<typeof hooks.getBaseViews>> | undefined
let hasSetupBaseViews = false

let lastInteractionWasKeyboard = false
let lastInteractionWasTouch = false
if (isWeb && typeof document !== 'undefined') {
  const trackInput = (event: Event) => {
    if (event.type === 'touchstart') {
      // A tap can synthesize mouseenter after touchend.
      lastInteractionWasTouch = true
    } else {
      lastInteractionWasKeyboard = event.type === 'keydown'
      if (event.type === 'mousemove') lastInteractionWasTouch = false
    }
  }
  for (const type of ['keydown', 'mousedown', 'mousemove', 'touchstart']) {
    document.addEventListener(type, trackInput)
  }
}

function hasAnimatedStyleValue(style: object) {
  for (const k in style) {
    const val: unknown = (style as Record<string, unknown>)[k]
    if (val && typeof val === 'object' && '_animation' in val) {
      return true
    }
  }
  return false
}

const staticFrame = () => null
const skipEffect = () => {}
const useInspectorId =
  !isProd && process.env.NODE_ENV === 'development' ? React.useId : () => ''
const useInspectorTypographyOptions =
  !isProd && process.env.NODE_ENV === 'development' && isWeb && isClient
    ? useTypographyOptions
    : () => undefined
const useInspectorEffect =
  !isProd && process.env.NODE_ENV === 'development' && isClient
    ? React.useEffect
    : skipEffect
const useInspectorLayoutEffect =
  !isProd && process.env.NODE_ENV === 'development' && isWeb
    ? useIsomorphicLayoutEffect
    : skipEffect

export function createComponent<
  ComponentPropTypes extends Record<string, any> = {},
  Ref extends ThestralUIElement = ThestralUIElement,
  BaseProps = never,
  BaseStyles extends object = never,
>(staticConfig: StaticConfig) {
  // Zero-runtime mode: compiler reference erasure is what removes this module
  // from the graph, and the bundle gate is what proves it. This is the loud
  // secondary failure for a reference erasure missed, and it lets Vite and
  // webpack fold the body to a stub. The full `process.env` comparison is
  // written out here on purpose: anything between it and the bundler (a helper,
  // a const, a config read) makes it unfoldable.
  if (process.env.THESTRALUI_RUNTIME === 'zero') {
    throw new Error(
      !isProd && process.env.NODE_ENV !== 'production'
        ? `[thestralui zero-runtime] createComponent ran in a zero-runtime graph. No ThestralUI component renderer ships in this mode, so a component reference survived compilation. Fix the site or move the owning module to a declared full-runtime island.`
        : '❌ Error 010'
    )
  }

  let config: ThestralUIInternalConfig | null = null
  let resolvedDefaultProps: Record<string, any> | undefined
  let resolvedStyleRevision = -1
  let resolvedStyleStaticConfig: StyleStaticConfig | undefined
  let animatedHosts: WeakMap<AnimationDriverLike, React.ComponentType<any>> | undefined

  const { Component, isText, isHOC } = staticConfig
  // Select once per component type so ordinary views never allocate a text effect.
  const useTextClippingEffect =
    isWeb && isText && !isHOC ? useIsomorphicLayoutEffect : skipEffect

  type ComponentType = ThestralUIComponent<
    ComponentPropTypes,
    Ref,
    BaseProps,
    BaseStyles,
    {}
  >

  let res: ComponentType

  const { displayName } = staticConfig

  function resolveStyleConfig() {
    config = config || getConfig()

    const styleRevision = getConfigRevisionState(config).revision
    if (resolvedStyleRevision !== styleRevision) {
      resolvedStyleRevision = styleRevision
      const nextStyleStaticConfig = getStyleStaticConfig(staticConfig, config)
      resolvedStyleStaticConfig = nextStyleStaticConfig
      resolvedDefaultProps = nextStyleStaticConfig.defaultProps
      // the relative-position default is a style, so it joins the base layer
      // under everything the call site writes. a styled HOC skips it: the
      // frame its render mounts owns the host element and its own default,
      // and a wrapper's base reaches that frame as call-site className, where
      // it would beat the frame's authored position (an absolute background
      // collapsing to relative)
      if (
        (isWeb
          ? config.settings.defaultPosition === 'relative'
          : config.settings.defaultPosition === 'static') &&
        !staticConfig.isText &&
        !staticConfig.isStyledHOC &&
        nextStyleStaticConfig.baseStyle?.position === undefined
      ) {
        resolvedStyleStaticConfig = {
          ...nextStyleStaticConfig,
          baseStyle: {
            position: config.settings.defaultPosition,
            ...nextStyleStaticConfig.baseStyle,
          },
        }
      }
    }
  }

  function useFrameInputs(propsInWithRef: ComponentPropTypes & { ref?: React.Ref<Ref> }) {
    'use no memo'

    // read the forwarded ref directly off the incoming props — do NOT clone the
    // whole object every render just to strip `ref`. the original props object is
    // passed straight through; `ref` is skipped in the getSplitStyles pass (so it
    // never forwards onto the host) and the composed ref is assigned explicitly
    // onto viewProps below.
    const forwardedRef = propsInWithRef.ref
    const propsIn = propsInWithRef as Omit<typeof propsInWithRef, 'ref'>

    resolveStyleConfig()
    const styleStaticConfig = resolvedStyleStaticConfig!

    // set variants through context
    // order is after default props but before props
    const { context } = staticConfig

    const styledContextValue: GenericProps | undefined = context
      ? React.use(context)
      : undefined

    const componentContext = React.useContext(ComponentContext)
    // merge both default props and styled context props - ensure order is preserved
    // merge styled context props over defaults, ensure order is preserved
    const [nextProps, overrides] = mergeComponentProps(
      propsIn.asChild ? undefined : resolvedDefaultProps,
      styledContextValue,
      propsIn
    )

    const props = nextProps as ViewProps | TextProps
    // Get animation driver - either from animatedBy prop lookup or context/config fallback
    const animationDriver: AnimationDriverLike | null = (() => {
      if (props.animatedBy && config) {
        // check animationDrivers for multi-driver config
        if (config.animationDrivers) {
          return (
            props.animatedBy in config.animationDrivers
              ? config.animationDrivers[props.animatedBy]
              : config.animations
          ) as AnimationDriverLike | null
        }
        // single driver config - only 'default' makes sense
        return props.animatedBy === 'default'
          ? (config.animations as AnimationDriverLike)
          : null
      }
      return (componentContext.animationDriver ??
        config?.animations ??
        null) as AnimationDriverLike | null
    })()

    const hasAnimationProp = Boolean(
      (!isHOC && 'transition' in props) ||
      (props.style && hasAnimatedStyleValue(props.style))
    )
    return {
      propsIn,
      forwardedRef,
      props,
      overrides,
      styleStaticConfig,
      componentContext,
      styledContextValue,
      animationDriver,
      hasAnimationProp,
    }
  }

  const component = function StyledComponentRenderer({
    frame,
  }: {
    frame: ReturnType<typeof useFrameInputs>
  }) {
    'use no memo'
    const {
      propsIn,
      forwardedRef,
      styleStaticConfig,
      componentContext,
      styledContextValue,
      animationDriver,
    } = frame
    let props = frame.props
    let overriddenContextProps: GenericProps | null = frame.overrides
    const { context } = staticConfig
    const debugProp = propsIn['debug'] as DebugProp
    const internalID = useInspectorId()
    const inspectorTypography = useInspectorTypographyOptions()

    if (!isProd && process.env.NODE_ENV === 'development') {
      if (startVisualizer) {
        startVisualizer()
        startVisualizer = undefined
      }
    }

    if (process.env.THESTRALUI_TARGET === 'native') {
      // todo this could be moved to a cleaner location
      if (!hasSetupBaseViews) {
        hasSetupBaseViews = true
        baseViews = hooks.getBaseViews?.()
      }
    }

    // test only
    if (!isProd && process.env.NODE_ENV === 'test') {
      const testRenderCount = propsIn['data-test-renders']
      if (
        testRenderCount &&
        typeof testRenderCount === 'object' &&
        !Object.isFrozen(testRenderCount)
      ) {
        testRenderCount.current = testRenderCount.current ?? 0
        testRenderCount.current += 1
      }
    }

    const hasTextAncestor = !!(
      isText &&
      (isWeb
        ? componentContext.inText
        : isAndroid && baseViews?.TextAncestor && React.use(baseViews.TextAncestor))
    )

    // Android native menus must receive direct press events before RNGH.
    const isInsideNativeMenu = useInsideNativeMenu()

    // pick up globalThis.time if set externally (e.g. by a profiling harness)
    if (
      !isProd &&
      process.env.NODE_ENV === 'development' &&
      !time &&
      (globalThis as any).time
    ) {
      time = (globalThis as any).time
    }
    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`non-thestralui time (ignore)`

    useInspectorEffect(() => {
      if (process.env.NODE_ENV === 'development') {
        let overlay: HTMLSpanElement | null = null

        const remove = () => {
          if (overlay) {
            try {
              overlay.parentNode?.removeChild(overlay)
              overlay = null
            } catch {
              // may have unmounted
            }
          }
        }

        const debugVisualizerHandler = (show = false) => {
          const node = stateRef.current.host as HTMLElement | undefined
          if (!node) return

          if (show) {
            if (overlay) return
            overlay = node.ownerDocument.createElement('span')
            overlay.style.inset = '0px'
            overlay.style.zIndex = '1000000'
            overlay.style.position = 'absolute'
            overlay.style.borderColor = 'red'
            overlay.style.borderWidth = '1px'
            overlay.style.borderStyle = 'dotted'

            const dataAt = node.getAttribute('data-at') || ''
            const dataIn = node.getAttribute('data-in') || ''

            const tooltip = node.ownerDocument.createElement('span')
            tooltip.style.position = 'absolute'
            tooltip.style.top = '0px'
            tooltip.style.left = '0px'
            tooltip.style.padding = '3px'
            tooltip.style.background = 'rgba(0,0,0,0.75)'
            tooltip.style.color = 'rgba(255,255,255,1)'
            tooltip.innerText = `${displayName || ''} ${dataAt} ${dataIn}`.trim()

            const currentOverlay = overlay
            void import('./typographyTokens').then(({ getTypography }) => {
              if (overlay !== currentOverlay || stateRef.current.host !== node) return
              const caption = getTypography('caption', {
                ...inspectorTypography,
                platform: 'web',
                bodyFamily: inspectorTypography?.bodyFamily ?? 'monospace',
              })
              Object.assign(tooltip.style, caption.style)
              currentOverlay.appendChild(tooltip)
              node.appendChild(currentOverlay)
            })
          } else {
            remove()
          }
        }

        debugKeyListeners = debugKeyListeners || new Set()
        debugKeyListeners.add(debugVisualizerHandler)
        if (inspectorVisible) debugVisualizerHandler(true)

        return () => {
          remove()
          debugKeyListeners?.delete(debugVisualizerHandler)
        }
      }
    }, [displayName, inspectorTypography])

    const groupContextParent = React.useContext(GroupContext)

    const useAnimations = animationDriver?.isStub
      ? undefined
      : (animationDriver?.useAnimations as UseAnimationHook | undefined)

    const componentState = useComponentState(
      props,
      animationDriver?.isStub ? null : animationDriver,
      staticConfig,
      config!,
      frame.hasAnimationProp
    )

    const {
      disabled,
      hasAnimationProp,
      isExiting,
      isHydrated,
      presence,
      presenceState,
      setState,
      noClass,
      state,
      stateRef,
      inputStyle,
      startedUnhydrated,
    } = componentState
    let { groupName } = componentState
    let { hasEnterStyle, isAnimated, willBeAnimated, platformPseudo } = componentState

    // adopt the props object useComponentState resolved: on the enter/exit presence
    // path it injects presence variants onto a fresh copy instead of mutating our
    // input (which, with no clone above, would be React's own props object)
    props = componentState.props as typeof props

    // latch on first render: animationDriver derives from the per-render
    // animatedBy prop, and the layout effect below is conditioned on
    // avoidReRenders — letting it flip between renders would change the hook
    // count mid-lifecycle (same latch pattern as hasAnimated in
    // useComponentState). ??= keeps the first value: false stays false.
    stateRef.current.avoidReRenders ??= !!animationDriver?.avoidReRenders

    const useReconcileEffect = stateRef.current.avoidReRenders
      ? useIsomorphicLayoutEffect
      : skipEffect
    // post-commit reconciliation of `nextState` with the committed React state.
    // `nextState` is the source of truth for the fast `setStateShallow` path; it
    // must stay populated until React actually commits the corresponding update,
    // otherwise a follow-up update in the same JS task would read a stale closure
    // `state` and bail on a false shallow-equal. once committed state matches
    // `nextState`, clear it. if they diverge (animated components' fast path never
    // calls into React), flush via componentState.setStateShallow here.
    useReconcileEffect(() => {
      // first: refresh the emitter latch while a self pseudo is active. the driver
      // keeps the last-emitted snapshot latched across re-renders (so an unrelated
      // render doesn't snap a hovered style back to base), but a render can change
      // the styles that FEED the pseudo merge — e.g. a row becoming active removes
      // its hover clause while still hovered — and the stale snapshot would keep
      // painting over the new base (hover-beats-active-during-scrub).
      // `updateStyleListener` is rebuilt each render over fresh props/state and
      // reads `nextState || state`, so re-invoking it re-emits the correct merged
      // style: identical values when the render was truly unrelated (no visual
      // change), fresh values when it wasn't. gate on the last-EMITTED pseudo state
      // (prevPseudoState), not React state — React state can lag the emitter by a
      // commit, and a stale-true `state.hover` here would resurrect a hover the
      // emitter already cleared. this must run BEFORE the nextState flush below so
      // the re-emit still sees the freshest pseudo state.
      const emitted = stateRef.current.prevPseudoState
      if (emitted && (emitted.hover || emitted.press || emitted.focus)) {
        stateRef.current.updateStyleListener?.()
      }

      const pendingState = stateRef.current.nextState
      if (!pendingState) return
      stateRef.current.nextState = undefined
      if (!isEqualShallow(state, pendingState)) {
        componentState.setStateShallow(pendingState)
      }
    })

    // renderer-driven pseudo states (setupPlatformDriver): the platform resolves
    // hover natively per hitbox and pushes flips here, replacing the
    // mouseEnter/mouseLeave lane on such renderers. the flip applies through the
    // same setStateShallow the event handlers use — under the (driver-opened)
    // avoidReRenders gate that's the emitter path: zero React commits, animated
    // per the declared transition or instant by default. press stays on the
    // responder event path (it must fire onPress anyway); the driver only owns
    // the hover trigger for now.
    useIsomorphicLayoutEffect(() => {
      if (!platformPseudo || props.disabled) return
      const pseudoDriver = getPlatformDriver()?.pseudo
      const host = stateRef.current.host
      if (!pseudoDriver || !host) return
      return pseudoDriver.subscribe(host, ({ hovered }) => {
        stateRef.current.setStateShallow?.({ hover: hovered })
      })
    }, [platformPseudo, props.disabled])

    // if our animation driver supports avoidReRenders, we'll replace this below with
    // a version that essentially uses an internall emitter rather than setting state
    // but still stores the current state and applies if it it needs to during render
    const baseSetStateShallow = componentState.setStateShallow
    let setStateShallow = baseSetStateShallow

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`use-state`

    // web-only - string-style not valid for native
    const renderProp = props.asChild ? undefined : props.render
    const isRenderString = !Component || typeof Component === 'string'

    // default to render prop, fallback to component (when both strings)
    const element = isWeb
      ? isRenderString
        ? renderProp || Component
        : Component
      : Component

    const BaseTextComponent = baseViews?.Text || element || 'span'
    const BaseViewComponent =
      baseViews?.View || element || (hasTextAncestor ? 'span' : 'div')
    const BaseComponent = isText ? BaseTextComponent : BaseViewComponent

    let elementType = BaseComponent

    const isAnimatedCustomComponent =
      animationDriver && isAnimated && animationDriver.needsCustomComponent

    if (isAnimatedCustomComponent) {
      if (
        process.env.THESTRALUI_TARGET === 'native' &&
        Component &&
        !isHOC &&
        typeof Component !== 'string'
      ) {
        // A View or Text substitution cannot display a photo or preserve an
        // editor. Create the animated host once per driver and component.
        let host = animatedHosts?.get(animationDriver)
        if (!host && animationDriver.createAnimatedComponent) {
          // A style adapter needs the driver on its inner host. Animating the
          // adapter itself would replace the native ref and image methods.
          const adapter = Component as {
            createAnimatedHost?: (
              wrap: NonNullable<AnimationDriverLike['createAnimatedComponent']>
            ) => React.ComponentType<any>
          }
          host = adapter.createAnimatedHost
            ? adapter.createAnimatedHost((view) =>
                animationDriver.createAnimatedComponent!(view)
              )
            : animationDriver.createAnimatedComponent(Component)
          ;(animatedHosts ||= new WeakMap()).set(animationDriver, host)
        }
        elementType = host ?? Component
      } else {
        elementType = animationDriver[isText ? 'Text' : 'View'] || elementType
      }
    }

    // internal use only. it says "a theme is already mounted above you, don't
    // read one again", which a styled HOC sets on everything its render
    // forwards props to. a `theme` key still wins: the HOC strips the caller's
    // theme before rendering, so one arriving here was set by the component
    // itself (Checkbox's activeTheme, Tabs' selected tab) and is the whole
    // reason that element exists. a null theme still inherits the parent.
    const outerTheme = (props as UseThemeWithStateProps)._outerTheme
    const disableThemeProp =
      process.env.THESTRALUI_TARGET === 'native'
        ? false
        : (props as { 'data-disable-theme'?: boolean })['data-disable-theme'] &&
          !('theme' in props) &&
          !outerTheme

    // a styled HOC leaves theming to the component it wraps and hands it the
    // theme prop. on native the HOC's own styles resolve to values here, so it
    // keeps a theme state that follows theme changes, and an HOC given a theme
    // themes itself and the wrapped component inherits it instead of applying
    // it a second time
    const hocThemesSelf =
      process.env.THESTRALUI_TARGET === 'native' && isHOC && 'theme' in props
    const disableTheme =
      disableThemeProp || (isHOC && process.env.THESTRALUI_TARGET !== 'native')

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`theme-props`

    const themeStateProps: UseThemeWithStateProps & {
      _needsStyleUpdate?: () => boolean
    } = {
      disable: disableTheme,
      shallow: props.themeShallow,
      debug: debugProp,
    }

    // Only authored themes need a subscription of their own.
    if ('theme' in props || outerTheme) {
      themeStateProps.name = props.theme || outerTheme
      if (props.theme) themeStateProps._outerTheme = outerTheme
    }
    if (!stateRef.current.optimizeForFirstRender) {
      // this ensures components with dark/light theme clauses re-render on
      // theme change even when using raw colors (not tokens), since
      // isListeningToTheme is set after useSplitStyles.
      themeStateProps._needsStyleUpdate =
        stateRef.current.themeNeedsUpdate ||
        (stateRef.current.themeNeedsUpdate = () => !!stateRef.current.isListeningToTheme)
    }
    // on native we optimize theme changes if fastSchemeChange is enabled, otherwise deopt
    if (process.env.THESTRALUI_TARGET === 'native') {
      themeStateProps.deopt = willBeAnimated
      // native fast path (experimental): stable proxy so the theme
      // subscription can hand updates to the per-render styled updater
      themeStateProps.nativeUpdate = stateRef.current.nativeUpdateProxy ||= (next) =>
        stateRef.current.nativeStyleUpdate?.(next) ?? false
    }

    if (!isProd && process.env.NODE_ENV === 'development') {
      if (debugProp && debugProp !== 'profile') {
        const name = `${
          displayName ||
          Component?.displayName ||
          Component?.name ||
          '[Unnamed Component]'
        }`

        const type =
          (hasEnterStyle ? '(hasEnter)' : ' ') +
          (isAnimated ? '(animated)' : ' ') +
          (noClass ? '(noClass)' : ' ') +
          (state.press || state.pressIn ? '(PRESSED)' : ' ') +
          (state.hover ? '(HOVERED)' : ' ') +
          (state.focus ? '(FOCUSED)' : ' ') +
          (state.focusWithin ? '(WITHIN FOCUSED)' : ' ') +
          (presenceState?.isPresent === false ? '(EXIT)' : '')

        const dataIs = propsIn['data-is'] || ''
        const banner = `<${name} /> ${internalID} ${dataIs ? ` ${dataIs}` : ''} ${type.trim()} (hydrated: ${isHydrated}) (unmounted: ${state.unmounted})`

        const ch = propsIn.children
        let childLog =
          typeof ch === 'string' ? (ch.length > 4 ? ch.slice(0, 4) + '...' : ch) : ''
        if (childLog.length) {
          childLog = `(children: ${childLog})`
        }

        if (isWeb) {
          console.info(`%c ${banner}`, 'background: green; color: white;')
          if (isServer) {
            log({ noClass, isAnimated, isWeb, inputStyle })
          } else {
            // if strict mode or something messes with our nesting this fixes:
            console.groupEnd()

            console.groupCollapsed(`${childLog} [inspect props, state, context 👇]`)
            log('props in:', propsIn)
            log('final props:', props)
            log({ state, staticConfig, elementType, themeStateProps })
            log({
              context,
              overriddenContextProps,
              componentContext,
            })
            log({ presence, isAnimated, isHOC, hasAnimationProp, useAnimations })
            console.groupEnd()
          }
        } else {
          console.info(
            `\n\n------------------------------\n${banner}\n------------------------------\n`
          )
          log(`children:`, props.children)
          log({ overriddenContextProps, styledContextValue })
          log({ noClass, isAnimated, isWeb, inputStyle })
        }
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`pre-theme-media`

    const [theme, themeState] = useThemeWithState(themeStateProps)

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`theme`

    // don't replace the animated driver component (set above) with the base element,
    // the render string is forwarded to it via viewProps.render instead
    if (!isAnimatedCustomComponent) {
      elementType = element || elementType
    }
    const isStringElement = typeof elementType === 'string'

    // stateRef.current is this instance's key into useMedia's per-component
    // States map (setMediaShouldUpdate below writes under the same key)
    const mediaState = useMedia(stateRef.current, debugProp, stateRef.current)

    setDidGetVariableValue(false)

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`media`

    const resolveValues =
      // if HOC + mounted + has animation prop, resolve as value so it passes non-variable to child
      (isAnimated && inputStyle !== 'css') ||
      (isHOC && state.unmounted === false && hasAnimationProp)
        ? 'value'
        : 'auto'

    const styleProps = {
      mediaState,
      noClass,
      resolveValues,
      isExiting,
      exitVariants:
        isExiting && isAnimated && isHydrated ? presenceState?.custom : undefined,
      isAnimated,
      willBeAnimated,
      canPlatformPseudo: componentState.platformPseudo,
      displayName,
      styledContext: styledContextValue,
      authoredProps: propsIn,
      // Use the same system match and inversion checks as token reads.
      // An authored root name can still follow the current appearance.
      followsSystemScheme:
        process.env.THESTRALUI_TARGET === 'native' &&
        supportsDynamicColorIOS &&
        !!themeState?.scheme &&
        !willBeAnimated &&
        !themeState.inverses &&
        !isThemeDeoptimized(themeState) &&
        doesRootSchemeMatchSystem(themeState.rootScheme),
      hasTextAncestor,
      prevStyle: isWeb ? undefined : stateRef.current.prevStyle,
    } as const

    const themeName = themeState?.name || ''

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`split-styles-prepare`

    const splitStyles = useSplitStyles(
      props,
      staticConfig,
      theme,
      themeName,
      state,
      styleProps,
      null,
      componentContext,
      groupContextParent,
      elementType,
      startedUnhydrated,
      debugProp,
      animationDriver,
      styleStaticConfig
    )

    const finalizedComponentState = componentState.finalizeStyleFlags(
      !!splitStyles?.hasEnterStyle,
      !!splitStyles?.platformPseudo
    )
    hasEnterStyle = finalizedComponentState.hasEnterStyle
    isAnimated = finalizedComponentState.isAnimated
    willBeAnimated = finalizedComponentState.willBeAnimated
    const willBeAnimatedClient = finalizedComponentState.willBeAnimatedClient
    platformPseudo = finalizedComponentState.platformPseudo

    groupName = (splitStyles?.frontendGroup ?? groupName) as typeof groupName
    const containerProp = splitStyles?.frontendContainer ?? props.container
    const containerName =
      (props.containerName as string | undefined) ||
      (typeof containerProp === 'string' ? containerProp : undefined)
    const containerType =
      (splitStyles?.frontendContainerType as string | undefined) ||
      (props.containerType as string | undefined) ||
      (containerProp ? 'inline-size' : undefined)
    const isContainer = !!containerType && containerType !== 'normal'

    // create new context with groups, or else siblings will grab the same one
    const allGroupContexts = useMemo((): AllGroupContexts | null => {
      if ((!groupName && !isContainer) || props.passThrough) {
        return groupContextParent
      }

      const listeners = new Set<GroupStateListener>()
      stateRef.current.group?.listeners?.clear()
      stateRef.current.group = {
        listeners,
        emit(state) {
          listeners.forEach((l) => l(state))
        },
        subscribe(cb) {
          listeners.add(cb)
          if (listeners.size === 1) {
            const update = stateRef.current.setStateShallow ?? baseSetStateShallow
            update({ hasDynGroupChildren: true })
          }
          return () => {
            listeners.delete(cb)
            if (listeners.size === 0) {
              const update = stateRef.current.setStateShallow ?? baseSetStateShallow
              update({ hasDynGroupChildren: false })
            }
          }
        },
      }

      // one entry object serves every key this component provides: the group
      // name and the container keys share the same state and emitter
      const entry: SingleGroupContext = {
        state: {
          pseudo: defaultComponentStateMounted,
          layout: isContainer ? stateRef.current.containerLayout : undefined,
        },
        subscribe: (listener) => {
          const dispose = stateRef.current.group?.subscribe(listener)
          return () => {
            dispose?.()
          }
        },
      }

      const next: AllGroupContexts = { ...groupContextParent }
      if (groupName) {
        next[groupName] = entry
      }
      if (isContainer) {
        // `@sm:` reads the nearest container of any name, so every container
        // writes the `@` key; a named one also writes `@name`. group names
        // cannot contain `@`, so the namespaces never collide
        next['@'] = entry
        if (containerName) {
          next[`@${containerName}`] = entry
        }
      }
      return next
    }, [
      baseSetStateShallow,
      props.passThrough,
      stateRef,
      groupName,
      containerName,
      isContainer,
      groupContextParent,
    ])

    const isPassthrough = !splitStyles

    // splitStyles === null === passThrough

    // native fast path (experimental): eligible
    // leaves commit theme-driven style updates straight to the native tree
    // and skip the re-render. eligibility is re-evaluated every render; the
    // pushed-state cache resets every render so no native state entry can
    // outlive the props/state that produced it. repeated toggles between
    // already-pushed themes are pure native (no style computation at all).
    if (process.env.THESTRALUI_TARGET === 'native') {
      const nativeEngine = getNativeStyleEngine()
      const canNativeUpdate =
        !!nativeEngine &&
        // A named container also publishes the child's render palette.
        // A direct write to the host alone cannot update that context.
        !(themeStateProps.name && props.children != null) &&
        !props.asChild &&
        !isPassthrough &&
        !isHOC &&
        !willBeAnimated &&
        !groupName &&
        !props.disableNativeStyle &&
        !staticConfig.ownsNativeRadius &&
        !needsNativeRadiusLayout(splitStyles.style)
      stateRef.current.nativePushedStates = canNativeUpdate ? new Set() : undefined
      // fresh render: the themeState captured below is current again, and the
      // render itself commits this state's styles, so pushes queued from the
      // previous render's props are dropped
      if (stateRef.current.nativeLink) {
        supersedeNativeViewStates(stateRef.current.nativeLink.id)
      }
      stateRef.current.nativeThemeState = undefined
      stateRef.current.nativeActiveState = canNativeUpdate ? themeState?.name : undefined

      // push one state's full computed style. keys pushed earlier but absent
      // from this style commit as null, resetting them to defaults just as a
      // real re-render does when a key disappears (media flip dropping a $sm
      // style, a removed prop).
      // nulled keys stay in nativePushedKeys: engine state tables retain them,
      // so every later cold push must keep nulling until a value returns.
      const pushViewState = canNativeUpdate
        ? (stateName: string, style: Record<string, unknown>) => {
            const sr = stateRef.current
            const outProps = nativeEngine.processStyleColors(style)
            if (sr.nativePushedKeys) {
              for (const key of sr.nativePushedKeys) {
                if (!(key in style)) outProps[key] = null
              }
            }
            const keys = (sr.nativePushedKeys ||= new Set())
            for (const key in outProps) keys.add(key)
            sr.nativePushedStates!.add(stateName)
            queueNativeViewState({
              id: sr.nativeLink!.id,
              state: stateName,
              props: outProps,
            })
          }
        : undefined

      stateRef.current.nativeStyleUpdate = canNativeUpdate
        ? (nextTheme) => {
            const sr = stateRef.current
            if (!sr.nativeLink || !nextTheme.theme) return false
            sr.nativeThemeState = nextTheme

            const stateName = nextTheme.name
            // a cascade that resolves to the already-committed state (a
            // pinned sub-theme under a toggling outer theme) changes nothing:
            // a real re-render would commit identical styles, so skip both
            // the push and the re-render
            if (stateName === sr.nativeActiveState) return true
            sr.nativeActiveState = stateName

            if (sr.nativePushedStates!.has(stateName)) {
              queueNativeViewState({ id: sr.nativeLink.id, state: stateName })
              return true
            }

            const proxiedTheme = getThemeProxied(
              themeStateProps,
              nextTheme,
              { current: null },
              { current: null }
            )
            const nextStyles = getSplitStyles(
              props,
              staticConfig,
              proxiedTheme,
              stateName,
              state,
              // media may have changed since render: the captured
              // styleProps.mediaState is a mount-time snapshot in
              // first-render mode, so resolve against the live global
              { ...styleProps, mediaState: getMedia() },
              null,
              componentContext,
              allGroupContexts,
              elementType,
              startedUnhydrated,
              debugProp,
              animationDriver,
              styleStaticConfig
            )
            if (!nextStyles?.style || needsNativeRadiusLayout(nextStyles.style))
              return false

            pushViewState!(stateName, nextStyles.style as Record<string, unknown>)
            return true
          }
        : undefined

      // a relevant media key flipped: every cached state entry was computed
      // under the old media state, so the warm cache clears and the current
      // theme recomputes cold (against the live global media, see above).
      // one dimension change fires one update per configured media key and in
      // first-render mode every subscriber passes the snapshot check each
      // time, so coalesce to a single recompute per event turn — by which
      // point every key has settled
      stateRef.current.nativeMediaUpdate = canNativeUpdate
        ? (onMiss) => {
            const sr = stateRef.current
            if (!sr.nativeLink) return false
            if (!sr.nativeMediaQueued) {
              sr.nativeMediaQueued = true
              queueMicrotask(() => {
                sr.nativeMediaQueued = false
                if (!sr.nativeLink || !sr.nativePushedStates || !sr.nativeStyleUpdate)
                  return
                sr.nativePushedStates.clear()
                // the same state name must recompute under the new media values
                sr.nativeActiveState = undefined
                if (!sr.nativeStyleUpdate(sr.nativeThemeState || themeState)) {
                  // couldn't commit natively after all: fall back to the
                  // re-render this update path had skipped
                  onMiss?.()
                }
              })
            }
            return true
          }
        : undefined

      stateRef.current.nativeResync = canNativeUpdate
        ? () => {
            const style = splitStyles.style as Record<string, unknown> | undefined
            if (style) pushViewState!(themeState?.name || '', style)
          }
        : undefined

      // a real render supersedes everything pushed since. explicitly reset
      // previously-pushed keys absent from this render's style, then commit
      // the fresh style right behind React's own commit.
      if (canNativeUpdate && stateRef.current.nativeLink) {
        const sr = stateRef.current
        const style = splitStyles.style as Record<string, unknown> | undefined
        if (style && sr.nativePushedKeys) {
          let dropped = false
          for (const key of sr.nativePushedKeys) {
            if (!(key in style)) {
              dropped = true
              break
            }
          }
          if (dropped) {
            pushViewState!(themeState?.name || '', style)
          }
        }
      }
    }

    // Merge style-resolved context overrides (issues #3670, #3676)
    // When styles set values that are also context keys (from variants, pseudos, media, etc),
    // we need to add them to overriddenContextProps so they propagate to children
    // Use either the component's own context or its parent's context (for styled() inheritance)
    let contextForOverride = staticConfig.context
    if (splitStyles?.overriddenContextProps) {
      const contextForProps =
        staticConfig.context || staticConfig.parentStaticConfig?.context
      if (contextForProps) {
        for (const key in splitStyles.overriddenContextProps) {
          overriddenContextProps = overriddenContextProps || {}
          overriddenContextProps[key] = splitStyles.overriddenContextProps[key]
        }
        // Use parent's context if this component doesn't have its own
        if (!staticConfig.context) {
          contextForOverride = contextForProps
        }
      }
    }

    // this component's own entry: same object under every key it provides
    const groupContext =
      groupName || isContainer ? allGroupContexts?.[groupName ?? '@'] || null : null

    // one tiny mutation 🙏 get width/height optimistically from raw values if possible
    // if set hardcoded it avoids extra renders
    if (
      !isPassthrough &&
      groupContext &&
      // avoids onLayout if we don't need it
      isContainer
    ) {
      const groupState = groupContext?.state
      if (groupState && groupState.layout === undefined) {
        if (splitStyles.style?.width || splitStyles.style?.height) {
          groupState.layout = {
            width: fromPx(splitStyles.style.width),
            height: fromPx(splitStyles.style.height),
          }
        }
      }
    }

    // avoids re-rendering if animation driver supports it
    // TODO believe we need to set some sort of "pendingState" in case it re-renders
    // CRITICAL: Skip avoidReRenders for components with enter/exit transitions
    // The exit state comes from AnimatePresence context, not local state, so
    // updateStyleListener can fire before the component re-renders with the new
    // presence value, causing wrong animation timing (e.g., using enter timing for exit)
    const hasEnterExitTransition =
      props.transition &&
      typeof props.transition === 'object' &&
      !Array.isArray(props.transition) &&
      ('enter' in props.transition || 'exit' in props.transition)

    if (
      !isPassthrough &&
      (hasAnimationProp || groupName || platformPseudo) &&
      animationDriver?.avoidReRenders &&
      !hasEnterExitTransition
    ) {
      const ogSetStateShallow = setStateShallow

      stateRef.current.updateStyleListener = () => {
        const emitStyle = stateRef.current.useStyleListener

        // if no animation driver is listening for style updates, fall back to normal re-render
        // this happens when a component has group prop but no transition/animation prop.
        // keep nextState populated until React actually commits the update — clearing it
        // here lets a subsequent setStateShallow in the same JS task (e.g. press-out
        // right after press-in) compare against a stale closure `state` and bail out,
        // losing the update. the post-commit layoutEffect below clears nextState once
        // React state has caught up.
        if (!emitStyle) {
          const pendingState = stateRef.current.nextState
          if (pendingState) {
            ogSetStateShallow(pendingState)
          }
          return
        }

        const updatedState = stateRef.current.nextState || state
        const mediaState = stateRef.current.nextMedia

        const nextStyles = getSplitStyles(
          props,
          staticConfig,
          theme,
          themeName,
          updatedState,
          mediaState ? { ...styleProps, mediaState } : styleProps,
          null,
          componentContext,
          allGroupContexts,
          elementType,
          startedUnhydrated,
          debugProp,
          animationDriver,
          styleStaticConfig
        )

        if (
          process.env.THESTRALUI_TARGET === 'native' &&
          (staticConfig.ownsNativeRadius || needsNativeRadiusLayout(nextStyles?.style))
        ) {
          // Layout-dependent styles must pass through the measured host before reaching the driver.
          setState({ ...updatedState })
          return
        }

        const effectiveTransition =
          nextStyles?.effectiveTransition ??
          props.transition ??
          (platformPseudo ? '0ms' : undefined)

        // update prev state for next comparison (includes group states)
        stateRef.current.prevPseudoState = extractPseudoState(updatedState)

        // a self pseudo being active means the emitted style is a transient hover/press/focus
        // override (it's not in React state under avoidReRenders), so the worklet must keep it
        // latched across incidental re-renders; when none is active this is the base and renders
        // own it again.
        const hasActivePseudo = Boolean(
          updatedState.hover ||
          updatedState.press ||
          updatedState.pressIn ||
          updatedState.focus ||
          updatedState.focusWithin
        )

        emitStyle(
          (nextStyles?.style || {}) as any,
          getReducedMotion() ? '0ms' : effectiveTransition,
          hasActivePseudo,
          process.env.THESTRALUI_TARGET === 'native'
            ? nextStyles?.nativeTextMetrics
            : undefined
        )
      }

      function updateGroupListeners() {
        const updatedState = stateRef.current.nextState!
        if (groupContext) {
          // notifyGroupSubscribers already copies only the tracked pseudo keys.
          notifyGroupSubscribers(
            groupContext,
            stateRef.current.group || null,
            updatedState
          )
        }
      }

      // a media change restyles only this instance: its useMedia emits through
      // this state ref. a context-wide emitter made every component in the
      // provider restyle on every other component's media change (quadratic).
      // one dimension change fires one update per changed media key, so like
      // nativeMediaUpdate this coalesces to a single restyle per event turn,
      // against the media state every key has settled to by then
      stateRef.current.mediaEmit ||= (next) => {
        const sr = stateRef.current
        sr.nextMedia = next
        if (sr.mediaEmitQueued) return
        sr.mediaEmitQueued = true
        queueMicrotask(() => {
          sr.mediaEmitQueued = false
          sr.updateStyleListener?.()
        })
      }

      stateRef.current.setStateShallow = (nextOrGetNext) => {
        const prev = stateRef.current.nextState || state
        const next =
          typeof nextOrGetNext === 'function' ? nextOrGetNext(prev) : nextOrGetNext

        if (next === prev || isEqualShallow(prev, next)) {
          return
        }

        // one thing we have to handle here and where it gets a bit more complex is group styles
        let canAvoidReRender = true
        for (const key in next) {
          if (!avoidReRenderKeys.has(key)) {
            canAvoidReRender = false
            break
          }
        }

        const updatedState = {
          ...prev,
          ...next,
        }
        stateRef.current.nextState = updatedState

        if (canAvoidReRender) {
          if (
            !isProd &&
            process.env.NODE_ENV === 'development' &&
            debugProp &&
            debugProp !== 'profile'
          ) {
            console.groupCollapsed(`[⚡️] avoid setState`, displayName, next, {
              updatedState,
              props,
            })
            console.info(stateRef.current.host)
            console.groupEnd()
          }

          updateGroupListeners()
          stateRef.current.updateStyleListener?.()
        } else {
          if (
            !isProd &&
            process.env.NODE_ENV === 'development' &&
            debugProp &&
            debugProp !== 'profile'
          ) {
            console.info(`[🐌] re-render`, { canAvoidReRender, next })
          }
          ogSetStateShallow(next)
        }
      }

      // needs to capture latest props (it's called from memoized `events`)
      setStateShallow = (state) => {
        stateRef.current.setStateShallow?.(state)
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`split-styles`

    // hide strategy will set this opacity = 0 until measured
    if (splitStyles) {
      if (
        !isPassthrough &&
        groupContext &&
        props.untilMeasured === 'hide' &&
        !stateRef.current.hasMeasured
      ) {
        if (!splitStyles.style) {
          splitStyles.style = {}
          splitStyles.viewProps.style = splitStyles.style
        }
        splitStyles.style.opacity = 0
        if (!isWeb) {
          splitStyles.style.pointerEvents = 'none'
          Object.assign(splitStyles.viewProps, {
            accessible: false,
            accessibilityElementsHidden: true,
            importantForAccessibility: 'no-hide-descendants',
            tabIndex: -1,
            pointerEvents: 'none',
          })
        }
      }
    }

    // only listen for changes if we are using raw theme values or media space, or dynamic media (native)
    // array = space media breakpoints
    const hasRuntimeMediaKeys = splitStyles?.hasMedia && splitStyles.hasMedia !== true
    const shouldListenForMedia =
      didGetVariableValue() ||
      hasRuntimeMediaKeys ||
      (noClass && splitStyles?.hasMedia === true)

    const mediaListeningKeys = hasRuntimeMediaKeys
      ? (splitStyles.hasMedia as Set<string>)
      : null
    if (!isProd && process.env.NODE_ENV === 'development' && debugProp === 'verbose') {
      console.info(`useMedia() createComponent`, shouldListenForMedia, mediaListeningKeys)
    }

    setMediaShouldUpdate(
      stateRef.current,
      shouldListenForMedia,
      mediaListeningKeys,
      stateRef.current.optimizeForFirstRender
    )

    const {
      viewProps: viewPropsIn = {},
      style: splitStylesStyle,
      classNames,
      pseudoGroups,
      mediaGroups,
    } = splitStyles || {}
    const groupSetRevision = useGroupSetRevision(pseudoGroups, mediaGroups)

    // native style stability: persist the resolved style for next render's
    // inline comparison (see getSplitStyles prevStyle tracking)
    if (!isWeb) {
      stateRef.current.prevStyle = splitStylesStyle || null
    }

    const propsWithAnimation = props as UseAnimationProps

    const {
      asChild,
      children,
      onPress,
      onLongPress,
      onPressIn,
      onPressOut,
      onHoverIn,
      onHoverOut,
      onMouseUp,
      onMouseDown,
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      onTransition,
      passThrough,
      onClick,
      theme: _themeProp,
      ...nonThestralUIProps
    } = viewPropsIn

    // these can ultimately be for DOM or custom animated views, so the type is loose
    let viewProps = nonThestralUIProps
    // Keep framework-only props out of the host copy, including explicit undefined.
    if ('themeShallow' in viewProps) delete viewProps.themeShallow
    if ('separator' in viewProps) delete viewProps.separator
    if ('forceStyle' in viewProps) delete viewProps.forceStyle
    if (
      process.env.THESTRALUI_TARGET === 'web' &&
      (viewProps.role === 'none' || viewProps.role === 'presentation')
    ) {
      delete viewProps['aria-orientation']
    }

    if (props.forceStyle) {
      viewProps.forceStyle = props.forceStyle
    }

    if (isHOC) {
      if (typeof _themeProp !== 'undefined' && !hocThemesSelf) {
        viewProps.theme = _themeProp
      }
      if (typeof passThrough !== 'undefined') {
        viewProps.passThrough = passThrough
      }
      // an HOC only wraps another component - its inner render produces the real
      // styled frame that owns behavior (press handlers, aria/data-state). forward
      // asChild to that inner frame so IT becomes the slot boundary, instead of the
      // wrapper consuming asChild here and forwarding only its own (often
      // behavior-less) props. fixes asChild items whose interaction is injected
      // below the wrapper (e.g. ToggleGroup.Item asChild -> XGroup.Item -> Button).
      if (typeof asChild !== 'undefined') {
        viewProps.asChild = asChild
        if (asChild) {
          Object.assign(viewProps, {
            ...(isWeb && { onClick }),
            onPress,
            onPressIn,
            onPressOut,
            onLongPress,
            onFocus,
            onBlur,
            onHoverIn,
            onHoverOut,
            onMouseEnter,
            onMouseLeave,
            onMouseDown,
            onMouseUp,
          })
        }
      }
      // an HOC layer doesn't animate itself (shouldUseAnimation is false for
      // isHOC); forward the animation lifecycle callback to the inner component
      // that does, so a user onTransition on a styled/HOC-wrapped animated
      // component (e.g. a skinned Dialog.Content) still reaches the driver and
      // composes with the component's own onTransition.
      if (typeof onTransition !== 'undefined') {
        viewProps.onTransition = onTransition
      }
    }

    // Static frames skip the driver's hooks and animation input entirely.
    let animationStyles: any
    let animatedText =
      process.env.THESTRALUI_TARGET === 'native'
        ? isText &&
          splitStyles?.nativeTextMetrics &&
          !splitStyles.nativeTextMetrics.inheritsFontSize
          ? null
          : componentContext.animatedText
        : null
    const shouldUseAnimation =
      // if it supports css vars we run it on server too to get matching initial style
      (inputStyle === 'css' ? willBeAnimatedClient : willBeAnimated) &&
      useAnimations &&
      !isHOC

    const hostStyle =
      process.env.THESTRALUI_TARGET === 'native' &&
      !isHOC &&
      !staticConfig.ownsNativeRadius
        ? fitNativeBorder(
            viewProps,
            splitStylesStyle,
            stateRef.current,
            !!baseViews?.isRTL
          )
        : splitStylesStyle

    let animatedRef
    let animationInput: Parameters<UseAnimationHook>[0] | undefined

    if (shouldUseAnimation) {
      const useStyleEmitter: UseStyleEmitter | undefined = animationDriver?.avoidReRenders
        ? (listener) => {
            stateRef.current.useStyleListener = listener
          }
        : undefined

      const effectiveTransition = componentState.reducedMotion
        ? '0ms'
        : (splitStyles?.effectiveTransition ??
          props.transition ??
          (platformPseudo ? '0ms' : undefined))

      // add effectiveTransition to splitStyles for drivers to consume
      if (splitStyles) {
        splitStyles.effectiveTransition = effectiveTransition
      }

      // update prev state for next comparison (needed for non-avoidReRenders drivers like CSS)
      // avoidReRenders path also updates this in updateStyleListener
      stateRef.current.prevPseudoState = extractPseudoState(state)

      animationInput = {
        ...(process.env.THESTRALUI_TARGET === 'native' && {
          inheritedText: splitStyles?.nativeTextMetrics?.inheritsFontSize
            ? componentContext.animatedText
            : null,
        }),
        props: propsWithAnimation,
        // clone style to prevent animation driver mutations from leaking to viewProps
        // during SSR/pre-hydration (CSS driver mutates style.transition in place)
        style: isHydrated ? hostStyle || {} : { ...hostStyle },
        styleState: splitStyles,
        useStyleEmitter,
        presence,
        componentState: state,
        styleProps,
        theme,
        themeName,
        staticConfig,
        stateRef,
        onTransition,
      }
    }

    // The frame's existing animation lifecycle selects the driver. Static frames
    // have no driver-owned state or animation input.
    const useFrameAnimation =
      animationInput && useAnimations
        ? useAnimations.bind(null, animationInput)
        : staticFrame
    const animations = useFrameAnimation()
    if (animations) {
      if (process.env.THESTRALUI_TARGET === 'native')
        animatedText = animations.textChannel
      if (animations.ref) {
        animatedRef = animations.ref
      }

      if (
        isHydrated &&
        animations &&
        asChild !== 'except-style' &&
        asChild !== 'except-style-web'
      ) {
        animationStyles = animations.style
        viewProps.style = animationStyles
        if (animations.className) {
          viewProps.className = `${state.unmounted === 'should-enter' ? 't_unmounted ' : ''}${viewProps.className || ''} ${animations.className}`
        }
      }
    }

    if (shouldUseAnimation && !isProd && process.env.NODE_ENV === 'development' && time)
      void time`animations`

    if (
      isWeb &&
      !isHydrated &&
      hasAnimationProp &&
      state.unmounted === 'should-enter' &&
      splitStyles?.programLifecycleStyleKeys?.enter?.has('opacity')
    ) {
      viewProps.className = `t_ssr_enter ${viewProps.className || ''}`
    }

    if (isExiting && isWeb) {
      viewProps.className = `t_exiting ${viewProps.className || ''}`
      viewProps.inert = true
    }

    if (
      !isProd &&
      process.env.NODE_ENV === 'development' &&
      props.untilMeasured &&
      !groupContext
    ) {
      console.warn(
        `Set untilMeasured on a group or query container so it can receive layout measurements.`
      )
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`destructure`

    if (
      !isPassthrough &&
      groupContext &&
      (isContainer || props.untilMeasured === 'hide')
    ) {
      nonThestralUIProps.onLayout = composeEventHandlers(
        nonThestralUIProps.onLayout,
        (e: LayoutEvent) => {
          if (
            process.env.THESTRALUI_TARGET === 'native' &&
            stateRef.current.layoutDisconnected
          )
            return
          const layout =
            isContainer && !isWeb
              ? containerContentSize(e.nativeEvent.layout, splitStyles.style)
              : e.nativeEvent.layout
          if (isContainer) stateRef.current.containerLayout = layout
          groupContext.state.layout = layout
          stateRef.current.group?.emit({
            layout,
          })
          if (
            !isWeb &&
            props.untilMeasured === 'hide' &&
            !(layout.width > 0 && layout.height > 0)
          )
            return
          // force re-render if measure strategy is hide
          if (!stateRef.current.hasMeasured && props.untilMeasured === 'hide') {
            setState((prev) => ({ ...prev }))
          }

          stateRef.current.hasMeasured = true
        }
      )
    }

    viewProps =
      hooks.usePropsTransform?.(
        // A JSX host is merged later, but DOM layout events must be handled here.
        process.env.THESTRALUI_TARGET === 'web' && React.isValidElement(elementType)
          ? elementType.type
          : elementType,
        nonThestralUIProps,
        stateRef,
        stateRef.current.willHydrate
      ) || nonThestralUIProps

    // the composed ref keeps one identity for the life of the component so react
    // never detaches and reattaches the host mid-life. that means it can't close
    // over forwardedRef, which would pin the first render's ref forever - read it
    // off stateRef instead, and record what it actually attached to so a swapped
    // ref can be handed the host below (#4031)
    stateRef.current.composedForwardedRef = forwardedRef

    if (!stateRef.current.composedRef) {
      stateRef.current.composedRef = composeRefs<ThestralUIElement>(
        (x: ThestralUIElement | null) => {
          const previousHost = stateRef.current.host
          stateRef.current.host = x as ThestralUIElement
          if (process.env.THESTRALUI_TARGET === 'native') {
            updateNativeStyleLink(stateRef.current, x)
          }
          // During a host replacement the next ref has already rendered.
          // Detach from the ref that actually received the previous host.
          const current =
            x || !previousHost
              ? stateRef.current.composedForwardedRef
              : stateRef.current.attachedForwardedRef
          stateRef.current.attachedForwardedRef = x ? current : undefined
          // The callback may measure immediately. Native hosts keep their
          // existing setup order.
          if (isWeb) setElementProps(x)
          setRef<ThestralUIElement>(current, x as ThestralUIElement)
        },
        isWeb ? undefined : setElementProps,
        animatedRef
      )
    }

    viewProps.ref = stateRef.current.composedRef

    const textProps = props as TextProps
    const clamped = isText && Boolean(textProps.numberOfLines ?? textProps.ellipsis)
    useTextClippingEffect(() => {
      const host = stateRef.current.host as HTMLElement | null
      if (clamped && host?.childElementCount) return observeClippedText(host)
    }, [clamped, elementType, props.children])

    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      onClick !== undefined &&
      staticConfig.neverSkipProps?.onClick
    ) {
      // native has no click of its own: a component that declares onClick as its
      // own prop (the DOM primitives, which build the payload from a press)
      // receives it untouched, rather than through the web press path below
      viewProps.onClick = onClick
    }

    // react only re-runs a ref callback when its identity changes, and ours never
    // does, so hand the host over by hand when a parent swaps the forwarded ref -
    // react-hook-form re-registering a field after reset() is the common case.
    // the comparison reads what the ref callback attached, never a value written
    // during render: a render-phase "previous" pointer reads back its own write
    // on react's second pass and the handover silently no-ops under StrictMode
    useIsomorphicLayoutEffect(() => {
      const attached = stateRef.current.attachedForwardedRef
      if (attached === forwardedRef) return
      // An earlier sibling may already have claimed this object ref in
      // the same layout pass. Only release a host we still own.
      if (
        attached &&
        (typeof attached === 'function' || attached.current === stateRef.current.host)
      ) {
        setRef<ThestralUIElement | null>(attached, null)
      }
      stateRef.current.attachedForwardedRef = forwardedRef
      if (stateRef.current.host) {
        setRef<ThestralUIElement>(forwardedRef, stateRef.current.host)
      }
    }, [forwardedRef])

    // handle pointer events (native: maps to touch events, web: no-op)
    usePointerEvents(props, viewProps)

    if (isExiting && !isWeb) {
      viewProps.pointerEvents = 'none'
      viewProps.focusable = false
      viewProps.accessible = false
      viewProps.accessibilityElementsHidden = true
      viewProps.importantForAccessibility = 'no-hide-descendants'
    }

    if (!isProd && process.env.NODE_ENV === 'development') {
      if (!isText && isWeb && !isHOC) {
        React.Children.toArray(props.children).forEach((item) => {
          // allow newlines because why not its annoying with mdx
          if (typeof item === 'string' && item !== '\n') {
            console.error(
              `Unexpected text node: ${item}. A text node cannot be a child of a <${displayName || propsIn.tag || 'View'}>.`,
              props
            )
          }
        })
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`events-hooks`

    const unPress = () => {
      setStateShallow(releasedPress)
    }

    useInspectorLayoutEffect(() => {
      if (process.env.NODE_ENV === 'development' && isWeb && debugProp === 'verbose') {
        function cssStyleDeclarationToObject(style: CSSStyleDeclaration) {
          const styleObject: Record<string, any> = {}
          for (let i = 0; i < style.length; i++) {
            let prop = style[i]
            styleObject[prop] = style.getPropertyValue(prop)
          }
          return styleObject
        }
        const computed = stateRef.current.host
          ? cssStyleDeclarationToObject(
              getComputedStyle(stateRef.current.host as Element)
            )
          : {}
        console.groupCollapsed(`Rendered > (opacity: ${computed.opacity})`)
        console.warn(stateRef.current.host)
        console.warn(computed)
        console.groupEnd()
      }
    })

    // Animation enter state machine: true -> 'should-enter' -> false
    // Stage 1: Set 'should-enter' synchronously before paint to apply enter clauses
    // Stage 2: After browser paint, set false to trigger CSS transition
    //
    // CRITICAL: useEffect does NOT guarantee post-paint execution!
    // See: https://thoughtspile.github.io/2021/11/15/unintentional-layout-effect/
    // When layoutEffect updates state → re-render before paint → useEffect flushes pre-paint
    // Solution: Double RAF ensures browser has actually painted before we transition
    useIsomorphicLayoutEffect(() => {
      if (state.unmounted === true && hasEnterStyle) {
        setStateShallow({ unmounted: 'should-enter' })
        return
      }

      if (state.unmounted) {
        // For CSS transitions, the browser must paint enter clauses before removing them.
        // Double RAF guarantees paint: first RAF schedules after current frame,
        // second RAF schedules after that frame completes (including paint).
        if (inputStyle === 'css') {
          let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setStateShallow({ unmounted: false }))
          })
          return () => cancelAnimationFrame(frame)
        }
        // Non-CSS drivers handle their own animation timing
        setStateShallow({ unmounted: false })
      }
    }, [state.unmounted, inputStyle])

    // unmount-only cleanup. this must NOT live on the enter effect above: that
    // effect re-runs on every unmounted transition (true -> 'should-enter' ->
    // false), and a cleanup there would run mid-lifecycle
    useIsomorphicLayoutEffect(() => {
      const instance = stateRef.current
      if (process.env.THESTRALUI_TARGET === 'native') instance.layoutDisconnected = false
      return () => {
        if (process.env.THESTRALUI_TARGET === 'native') instance.layoutDisconnected = true
        componentSetStates.delete(setState)
        if (instance.webPress) {
          clearTimeout(instance.webPress.timer)
          instance.webPress = undefined
        }
      }
    }, [])

    useIsomorphicLayoutEffect(() => {
      let disposeSafeArea: (() => void) | undefined
      if (splitStyles?.usesSafeArea) {
        const updateSafeArea = () => {
          setState((previous) => ({ ...previous }))
        }
        disposeSafeArea = subscribeToSafeArea(updateSafeArea)
        // close the render-to-subscribe race: the provider tracker may have
        // published new insets after this component evaluated its styles.
        if (process.env.THESTRALUI_TARGET === 'native') {
          updateSafeArea()
        }
      }

      if (!pseudoGroups && !mediaGroups) return disposeSafeArea
      if (!groupContextParent) return disposeSafeArea
      const disposeGroup = subscribeToContextGroup({
        groupContext: groupContextParent,
        setStateShallow,
        mediaGroups,
        pseudoGroups,
      })
      if (!disposeSafeArea) return disposeGroup
      return () => {
        disposeSafeArea()
        disposeGroup?.()
      }
    }, [groupContextParent, splitStyles?.usesSafeArea, groupSetRevision])

    const groupEmitter = stateRef.current.group
    useIsomorphicLayoutEffect(() => {
      if (!groupContext || !groupEmitter) return

      notifyGroupSubscribers(groupContext, groupEmitter, state)
    }, [groupContext, groupEmitter, state])

    // if its a group its gotta listen for pseudos to emit them to children

    // native flat-value clauses surface the interaction states they reference
    // so the component attaches the matching events.
    const conditionalStates = !disabled ? splitStyles?.programStates : undefined

    const runtimePressStyle =
      conditionalStates?.has('press') || conditionalStates?.has('active')
    const runtimeFocusStyle = conditionalStates?.has('focus')
    const runtimeFocusVisibleStyle = conditionalStates?.has('focus-visible')

    const parentFocus = componentContext.setParentFocusState
    const hasDynamicGroupChildren = Boolean(groupName && state.hasDynGroupChildren)
    const attachFocus = Boolean(
      (isWeb && (hasDynamicGroupChildren || conditionalStates?.has('focus-within'))) ||
      runtimePressStyle ||
      runtimeFocusStyle ||
      runtimeFocusVisibleStyle ||
      onFocus ||
      onBlur ||
      parentFocus
    )

    const pressAction =
      onPress || onLongPress || (process.env.THESTRALUI_TARGET === 'web' && onClick)
    // A recycled row can keep its handlers attached while changing records.
    // Either identifier can be shared by all rows. Compare them separately
    // so a change to either ends the contact, while fresh callbacks still
    // work for the same record.
    // Track tap and hold independently. Either action can disappear or
    // become available while the other keeps the same responder attached.
    const androidPressActions = !isWeb ? (onPress ? 1 : 0) | (onLongPress ? 2 : 0) : 0
    const androidPressTarget = androidPressActions
      ? JSON.stringify([viewProps.testID, props.id])
      : undefined
    const androidNativeID = !isWeb && pressAction ? viewProps.nativeID : undefined
    const hasRealPressEvents = Boolean(pressAction || onPressOut || onPressIn)
    const needsPressState = Boolean(hasDynamicGroupChildren || runtimePressStyle)
    const attachPress = Boolean(
      needsPressState || hasRealPressEvents || onMouseDown || onMouseUp
    )

    const runtimeHoverStyle = conditionalStates?.has('hover')
    // with a platform pseudo driver the hover STATE is driver-sourced; only keep
    // the JS hover listeners when something else needs them (dynamic group
    // children, or the user's own onMouseEnter/Leave handlers below).
    const needsHoverState = Boolean(
      hasDynamicGroupChildren || (runtimeHoverStyle && !platformPseudo)
    )
    const attachHover =
      (isWeb || isNativeDesktop) &&
      !!(needsHoverState || onHoverIn || onHoverOut || onMouseEnter || onMouseLeave)

    // check presence rather than value to prevent reparenting bugs
    // allows for onPress={x ? function : undefined} without re-ordering dom
    const webSlotHost =
      isWeb &&
      asChild &&
      !isHOC &&
      (asChild === 'web' ||
        asChild === 'except-style-web' ||
        (React.isValidElement(children) && typeof children.type === 'string'))
    const shouldAttach =
      !isExiting &&
      !disabled &&
      (!asChild || !isWeb || webSlotHost) &&
      (attachFocus || attachPress || attachHover || runtimeHoverStyle)

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`events-setup`

    if (!isProd && process.env.NODE_ENV === 'development' && debugProp === 'verbose') {
      log(`🪩 events()`, {
        runtimeFocusStyle,
        runtimePressStyle,
        runtimeHoverStyle,
        runtimeFocusVisibleStyle,
        attachPress,
        attachFocus,
        attachHover,
        shouldAttach,
        needsHoverState,
      })
    }

    const role = viewProps.role ?? viewProps.accessibilityRole
    const pressTarget =
      !isHOC &&
      !isPassthrough &&
      (hasRealPressEvents ||
        (process.env.THESTRALUI_TARGET === 'native' &&
          role &&
          /^(button|checkbox|combobox|link|radio|switch|tab)$/.test(role)))

    let keyRole: string | undefined
    if (pressTarget) {
      if (process.env.THESTRALUI_TARGET === 'native') {
        applyNativePressTarget(
          viewProps,
          splitStyles?.style,
          stateRef.current,
          undefined,
          componentContext.pressAxis,
          componentContext.pressGap
        )
        // Android maps "accessible" to keyboard focus. Setting it implicitly on
        // a skipped target can scroll a hidden carousel copy into view on mount.
        // Keep the reading label and respect an explicit accessibility choice.
        const skipFocus =
          isAndroid && viewProps.tabIndex === -1 && viewProps.accessible == null
        viewProps.accessible ??= !skipFocus && (!!asChild || !containsAction(children))
        if (skipFocus) viewProps.importantForAccessibility ??= 'yes'
        if (
          (viewProps.accessible || skipFocus) &&
          !viewProps['aria-labelledby'] &&
          !viewProps.accessibilityLabelledBy
        ) {
          const name =
            viewProps['aria-label']?.trim() ||
            viewProps.accessibilityLabel?.trim() ||
            getPressLabel(children, baseViews, isText)?.replace(/\s+/g, ' ').trim()
          if (viewProps['aria-label'] != null) viewProps['aria-label'] = name || undefined
          viewProps.accessibilityLabel = name || undefined
        }
      } else {
        viewProps['data-pressable'] = ''
        const host = asChild
          ? children
          : isAnimatedCustomComponent
            ? BaseComponent
            : elementType
        const tag = host?.type ?? host
        const hostProps = host?.props
        const actionRole = hostProps?.role ?? role
        const link = tag === 'a' && (hostProps?.href ?? viewProps.href) == null
        if (
          (!actionRole || /^(button|tab|checkbox|switch|radio|link)$/.test(actionRole)) &&
          (tag === 'div' ||
            tag === 'span' ||
            tag === 'li' ||
            tag === 'fieldset' ||
            tag === 'img' ||
            link) &&
          pressAction &&
          (children != null ||
            viewProps['aria-label'] ||
            viewProps['aria-labelledby'] ||
            viewProps.alt)
        ) {
          viewProps.role = actionRole ?? (link ? 'link' : 'button')
          viewProps.tabIndex ??= hostProps?.tabIndex ?? (disabled ? -1 : 0)
          const ownsKeys =
            actionRole &&
            (viewProps.onKeyDown ||
              viewProps.onKeyUp ||
              hostProps?.onKeyDown ||
              hostProps?.onKeyUp)
          if (!disabled && !ownsKeys) keyRole = viewProps.role
        }
      }
    }

    const events: Partial<ThestralUIComponentEvents> | null = shouldAttach
      ? {
          ...((attachHover || attachPress) && {
            onMouseEnter: (e) => {
              const next: Partial<typeof state> = {}
              // Don't set hover on touch devices - touch triggers mouseenter
              // but there's no corresponding mouseleave on touch end
              if (needsHoverState && !lastInteractionWasTouch) {
                next.hover = true
              }
              if (needsPressState) {
                if (state.pressIn) {
                  next.press = true
                }
              }
              setStateShallow(next)
              onHoverIn?.(e)
              onMouseEnter?.(e)
            },
            onMouseLeave: (e) => {
              const next: Partial<typeof state> = {}
              if (needsHoverState) {
                next.hover = false
              }
              if (needsPressState) Object.assign(next, releasedPress)
              setStateShallow(next)
              onHoverOut?.(e)
              onMouseLeave?.(e)
            },
          }),
          ...(attachPress && {
            onPressOut: (e) => {
              unPress()
              onPressOut?.(e)
              if (!isWeb) onMouseUp?.(e)
            },
            onPressIn: (e) => {
              if (needsPressState) {
                setStateShallow({
                  press: true,
                  pressIn: true,
                })
              }
              onPressIn?.(e)
              if (!isWeb) onMouseDown?.(e)
              if (isWeb) {
                componentSetStates.add(setState)
                webPressOwners.set(setState, stateRef.current)
              }
            },

            onPress: (e) => {
              unPress()
              // The context menu won this contact. The nested row still
              // needs its release cleanup, but must not also activate.
              if (isAndroid && componentContext.androidMenuHold) {
                componentContext.androidMenuHold.resolve?.(e)
                if (componentContext.androidMenuHold.current) return
              }
              if (process.env.THESTRALUI_TARGET === 'web') {
                onClick?.(e)
              }
              // A form control must be able to tell a consumer's explicit
              // stopPropagation from this host's default press isolation.
              onPress?.(e)
              if (process.env.THESTRALUI_TARGET === 'web' && (onPress || onClick)) {
                e.stopPropagation()
              }
              if (isWeb && !onPress && !onClick && onLongPress && e.detail === 0) {
                e.stopPropagation()
                onLongPress(e)
              }
            },
            onLongPress:
              isAndroid && componentContext.androidMenuHold && onLongPress
                ? (e) => {
                    if (!componentContext.androidMenuHold?.current) onLongPress(e)
                  }
                : onLongPress,
          }),
          ...(attachFocus && {
            onFocus: (e) => {
              const next: Partial<typeof state> = {}
              if (parentFocus) {
                parentFocus({ focusWithin: true })
                next.focusWithin = true
              }
              // React bubbles focus from editors and nested actions. Keep that
              // event for focus-within and listeners, but only style its owner.
              const ownsFocus = !isWeb || e?.target === e?.currentTarget
              if (isWeb) next.focusWithin = true
              next.focus = ownsFocus
              if (runtimeFocusVisibleStyle) {
                // Android actions receive input focus from keys or explicit
                // focus requests. Taps use the responder path. Focus bubbles
                // from children, so only outline the action that owns it.
                next.focusVisible = isWeb
                  ? ownsFocus && lastInteractionWasKeyboard
                  : (!!pressTarget || viewProps.tabIndex === 0) &&
                    !staticConfig.isInput &&
                    e?.target === e?.currentTarget
              }
              setStateShallow(next)
              onFocus?.(e)
            },
            onBlur: (e) => {
              parentFocus?.({ focusWithin: false })
              setStateShallow({
                focus: false,
                focusVisible: false,
                focusWithin: false,
              })
              onBlur?.(e)
            },
          }),
        }
      : null

    // press plumbing detached mid-press (a conditional pressStyle/onPress removed
    // by the same tap's re-render racing the touch-up, e.g. a selection flip):
    // the release then lands on detached handlers and press latches true,
    // sticking the press wash with no recovery on native. with no handlers
    // attached no future event can clear it, so any active press is
    // definitionally stale — drop it. group subscribers keep theirs: their press
    // may be parent-driven, and the group channel still delivers its release.
    useIsomorphicLayoutEffect(() => {
      const current = stateRef.current
      if (current.webPress && (disabled || !onLongPress)) {
        clearTimeout(current.webPress.timer)
        current.webPress.timer = undefined
        if (disabled) {
          // The browser can still send this contact's click after re-enabling.
          // Drop the grant and its callbacks, retaining only the click guard
          // until the next physical press. Keyboard clicks remain independent.
          const { active, suppressClick, lastTouch } = current.webPress
          current.webPress =
            active || suppressClick ? { suppressClick: true, lastTouch } : undefined
        }
      }
      // A press clause can keep the observer attached when the actual
      // action goes away. A new action must start with a fresh contact.
      const actionChanged =
        !isWeb &&
        (current.androidPressActions !== androidPressActions ||
          current.androidPressTarget !== androidPressTarget ||
          current.androidNativeID !== androidNativeID)
      if (actionChanged) {
        current.androidPressActions = androidPressActions
        current.androidPressTarget = androidPressTarget
        current.androidNativeID = androidNativeID
      }
      const cancelMenu = current.cancelNativeMenuPress
      if (!shouldAttach || !attachPress || actionChanged) cancelMenu?.()
      const hadPressPlumbing = current.hadAttachPress
      current.hadAttachPress = attachPress
      if (
        ((hadPressPlumbing && !attachPress) || (actionChanged && cancelMenu)) &&
        !pseudoGroups?.size
      ) {
        const clearPress = current.setStateShallow ?? current.baseSetStateShallow
        clearPress?.(releasedPress)
      }
    }, [
      attachPress,
      shouldAttach,
      androidPressActions,
      androidPressTarget,
      androidNativeID,
      pseudoGroups,
      disabled,
      !!onLongPress,
    ])

    if (process.env.THESTRALUI_TARGET === 'native' && events && !asChild) {
      // replicating TouchableWithoutFeedback
      Object.assign(events, {
        androidPressActions,
        androidPressTarget,
        observePressOnly: !hasRealPressEvents,
        // An opaque child may render an independent action. Let responder
        // negotiation determine ownership when there are descendants.
        observeUnclaimedPress:
          !hasRealPressEvents &&
          attachPress &&
          children != null &&
          typeof children === 'object',
        androidMenuHold: isAndroid ? componentContext.androidMenuHold : undefined,
        cancelable:
          (props as Partial<ThestralUIComponentEvents>).cancelable ??
          !viewProps.rejectResponderTermination,
        disabled: disabled,
        hitSlop: viewProps.hitSlop,
        delayLongPress: viewProps.delayLongPress,
        delayPressIn: viewProps.delayPressIn,
        delayPressOut: viewProps.delayPressOut,
        minPressDuration:
          (props as Partial<ThestralUIComponentEvents>).minPressDuration ?? 0,
      })
    }

    if (disabled && !isExiting) {
      // Disabling activation must not swallow passive focus and hover events.
      if (onFocus) viewProps.onFocus = onFocus
      if (onBlur) viewProps.onBlur = onBlur
      const enter = onMouseEnter ?? props.onMouseEnter
      const leave = onMouseLeave ?? props.onMouseLeave
      if (onHoverIn || enter)
        viewProps.onMouseEnter = (event: React.MouseEvent<HTMLDivElement>) => {
          onHoverIn?.(event)
          enter?.(event)
        }
      if (onHoverOut || leave)
        viewProps.onMouseLeave = (event: React.MouseEvent<HTMLDivElement>) => {
          onHoverOut?.(event)
          leave?.(event)
        }
    }

    if (process.env.THESTRALUI_TARGET === 'web' && events) {
      Object.assign(viewProps, getWebEvents(events, stateRef.current, viewPropsIn))
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`events`

    if (!isProd && process.env.NODE_ENV === 'development' && debugProp === 'verbose') {
      log(`events`, { events, attachHover, attachPress })
    }

    // EVENTS native - handles focus/blur, input special cases, and RNGH press handling
    // Skip gesture setup for HOC components - they may return null which crashes GestureDetector
    // hasRealPressEvents distinguishes user-provided handlers from events.onPress
    // synthesized for press clauses alone — only the former should claim the responder.
    let pressDebugName: string | null = null
    if (process.env.THESTRALUI_TARGET === 'native') {
      const propsWithHref = props as typeof props & { href?: unknown }
      const propsInWithHref = propsIn as typeof propsIn & { href?: unknown }
      const pressDebugDetail =
        props.testID ??
        propsIn.testID ??
        props.accessibilityLabel ??
        propsIn.accessibilityLabel ??
        (typeof propsWithHref.href === 'string' ? propsWithHref.href : null) ??
        (typeof propsInWithHref.href === 'string' ? propsInWithHref.href : null)
      pressDebugName = displayName
        ? pressDebugDetail
          ? `${displayName}:${pressDebugDetail}`
          : displayName
        : pressDebugDetail || null
    }
    const pressGesture = useEvents(
      asChild ? null : events,
      viewProps,
      stateRef,
      staticConfig,
      isHOC,
      isInsideNativeMenu,
      pressDebugName,
      hasRealPressEvents
    )

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`hooks`

    if (process.env.THESTRALUI_TARGET === 'web' && keyRole) {
      webPressKeys(viewProps, keyRole, events?.onPressIn, events?.onPressOut)
    }

    if (asChild && !isHOC) {
      elementType = Slot
      if (disabled) {
        viewProps.disabled = true
      } else if (process.env.THESTRALUI_TARGET === 'web') {
        // A DOM target already got the full host event contract above.
        // A component target must translate the original callbacks itself.
        if (!webSlotHost)
          Object.assign(viewProps, {
            onClick,
            onPress,
            onPressIn,
            onPressOut,
            onLongPress,
            onFocus,
            onBlur,
            onMouseDown,
            onMouseUp,
            onHoverIn,
            onHoverOut,
            onMouseEnter,
            onMouseLeave,
          })
      } else {
        // An interactive material owns its platform feedback. Forward
        // callbacks without painting a second press effect above it.
        const ownsFeedback =
          React.isValidElement<{ interactive?: boolean }>(children) &&
          children.props.interactive
        Object.assign(viewProps, {
          onPress,
          onLongPress,
          onPressIn: ownsFeedback ? onPressIn : (events?.onPressIn ?? onPressIn),
          onPressOut: ownsFeedback ? onPressOut : (events?.onPressOut ?? onPressOut),
          onFocus: events?.onFocus ?? onFocus,
          onBlur: events?.onBlur ?? onBlur,
          onHoverIn,
          onHoverOut,
          onMouseEnter,
          onMouseLeave,
        })
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`spaced-as-child`

    let content: ReactNode | undefined

    const ownsTheme =
      !disableTheme && splitStyles && themeStateProps.name && themeState.isNew
    const opaqueHost = isWeb && Component && !isHOC && !staticConfig.acceptsClassName
    if (isWeb && ownsTheme && !opaqueHost) {
      viewProps.className = `${viewProps.className || ''} ${themeClassName(themeState)}`
    }

    // Native compiled children observe a named host's snapshot while keeping
    // its canonical id for engine links. Inheriting hosts forward the scope.
    // A named HOC encloses the frame's children even when the frame is shallow.
    const scopeId = disableTheme
      ? getThemeProviderScope(themeState) || themeState.id
      : ownsTheme && (!props.themeShallow || outerTheme)
        ? isWeb
          ? getThemeProviderScope(themeState)!
          : themeState
        : (themeState.parentScope ?? themeState.parentId!)
    const plainHost =
      !propsIn.asChild &&
      !asChild &&
      (isWeb
        ? typeof elementType === 'string'
        : !Component && !renderProp && !isAnimatedCustomComponent)
    let rawChildren = isPassthrough ? propsIn.children : children
    // Slot clones its child. Keep the matching animated host on native
    // primitives without replacing composite children or adding a wrapper.
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      asChild === true &&
      !isHOC &&
      !isPassthrough &&
      isAnimatedCustomComponent &&
      React.isValidElement<Record<string, unknown>>(rawChildren)
    ) {
      const host =
        rawChildren.type === baseViews?.View
          ? animationDriver.View
          : rawChildren.type === baseViews?.Text
            ? animationDriver.Text
            : undefined
      if (host)
        rawChildren = React.createElement(host, {
          ...rawChildren.props,
          key: rawChildren.key,
        })
    }
    if (staticConfig.isZStack && !isPassthrough && !asChild) {
      // Keep the first layer in normal flow to give an unsized stack its
      // intrinsic height. Later layers fill it without claiming empty space.
      let first = true
      const Layer = isWeb ? 'div' : BaseViewComponent
      rawChildren = React.Children.map(rawChildren, (child) => {
        if (child == null) return child
        if (first) {
          first = false
          return child
        }
        return React.createElement(
          Layer,
          {
            style: {
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              ...(isWeb && { pointerEvents: 'none' }),
            },
            // The shared box-none rule restores hit testing on actual children.
            ...(isWeb ? { className: '_pe-boxnone' } : { pointerEvents: 'box-none' }),
          },
          child
        )
      })
    }
    const clippedStyle = viewProps.style as React.CSSProperties | undefined
    // Keep the expansion pseudo-element on the host, outside the clipped
    // paint layer. A small avatar still needs to clip its image to the radius.
    if (
      process.env.THESTRALUI_TARGET === 'web' &&
      plainHost &&
      pressTarget &&
      !isText &&
      (elementType === 'div' || elementType === 'span') &&
      (clippedStyle?.overflow ?? props.overflow) === 'hidden'
    ) {
      viewProps.style = { ...clippedStyle, overflow: 'visible' }
      if (rawChildren != null)
        rawChildren = React.createElement(
          elementType,
          {
            style: {
              display: 'flex',
              flexDirection: 'inherit',
              alignItems: 'inherit',
              justifyContent: 'inherit',
              gap: 'inherit',
              width: '100%',
              height: '100%',
              position: 'relative',
              borderRadius: 'inherit',
              overflow: 'hidden',
            },
          },
          rawChildren
        )
    }
    const hostChildren =
      plainHost && rawChildren && typeof rawChildren === 'object' ? (
        <ThemeStateContext.Provider value={scopeId}>
          {rawChildren}
        </ThemeStateContext.Provider>
      ) : (
        rawChildren
      )

    // Keep the optimized native host when layout switches to passThrough.
    // useChildren also reads TextAncestor, so it must run every render.
    const passthroughProps = isPassthrough ? { style: { display: 'contents' } } : null
    const childrenFromHooks = hooks.useChildren?.(
      isPassthrough ? BaseComponent : elementType,
      hostChildren,
      passthroughProps ?? viewProps,
      isPassthrough
    )

    if (isPassthrough && propsIn.asChild) {
      content = <Slot>{rawChildren}</Slot>
    } else if (isPassthrough) {
      content =
        childrenFromHooks ||
        React.createElement(BaseComponent, passthroughProps, hostChildren)
    } else {
      const isRenderPropString = typeof renderProp === 'string'

      // here elementType is either the custom animated driver view, or base view.
      // the optimized base view would replace a custom render host, so skip it then
      if (childrenFromHooks && (!renderProp || isRenderPropString)) {
        content = childrenFromHooks
      }

      // this ONLY handles the case where render is NOT a string
      // either direct JSX, or a function that returns JSX, we always clone
      if (renderProp && !isRenderPropString) {
        const out = getCustomRender(
          renderProp,
          content || children,
          viewProps,
          componentState
        )
        if (out) {
          viewProps = out.viewProps
          if (
            isAnimatedCustomComponent &&
            (elementType as any)['acceptRenderProp'] &&
            typeof out.elementType === 'string'
          ) {
            // an animated driver view is active and owns the (possibly array)
            // style; forward the render tag so the view renders the element
            // itself (see acceptRenderProp) instead of us swapping in a raw DOM
            // tag, which would leak the animated style array onto a plain element
            // (React DOM throws setting an array on a CSSStyleDeclaration).
            viewProps.render = out.elementType
          } else {
            elementType = out.elementType
          }
        }
      }

      if (!content) {
        // web-only, forward render string to custom animated driver components
        // (they render the tag themselves, see acceptRenderProp in drivers)
        if (isRenderPropString && elementType['acceptRenderProp']) {
          viewProps.render = renderProp
        }

        if (process.env.THESTRALUI_TARGET === 'web' && elementType === 'a' && disabled) {
          // aria-disabled does not suppress activation via the keyboard,
          // context menu or a link opened in a new tab.
          delete viewProps.href
        }
        content = React.createElement(elementType, viewProps, content || hostChildren)
        if (
          process.env.THESTRALUI_TARGET === 'native' &&
          !shouldUseAnimation &&
          !isHOC &&
          !staticConfig.isDOM &&
          !asChild &&
          splitStyles?.nativeTextMetrics?.inheritsFontSize &&
          componentContext.animatedText &&
          animationDriver?.useTextMetrics
        ) {
          content = (
            <NativeTextBinding
              element={content as ReactElement<any>}
              useTextMetrics={animationDriver.useTextMetrics}
              inheritedText={componentContext.animatedText}
              lineHeight={splitStyles.nativeTextMetrics.lineHeight}
              isInput={staticConfig.isInput}
            />
          )
        }
      }

      if (!isProd && process.env.NODE_ENV === 'development' && time)
        void time`use-children`
    }

    // wrap with GestureDetector for RNGH press handling (native only, no-op on web)
    // Skip for HOC and composite components - they pass press events to inner component instead
    if (process.env.THESTRALUI_TARGET === 'native') {
      const isCompositeComponent = !isHOC && Component && typeof Component !== 'string'
      content = wrapWithGestureDetector(
        content,
        pressGesture,
        stateRef,
        isHOC,
        isCompositeComponent,
        hasRealPressEvents && !isInsideNativeMenu
      )
    }

    // needs to reset the presence state for nested children
    // Use the resolved animationDriver (handles multi-driver config)
    const ResetPresence = animationDriver?.isStub
      ? undefined
      : animationDriver?.ResetPresence
    const needsReset = Boolean(
      // not when passing down to child
      !asChild &&
      // not when passThrough
      splitStyles &&
      // not when HOC
      !isHOC &&
      ResetPresence &&
      willBeAnimated &&
      (hasEnterStyle || presenceState)
    )
    // avoid re-parenting
    const hasEverReset = stateRef.current.hasEverResetPresence
    if (needsReset && !hasEverReset) {
      stateRef.current.hasEverResetPresence = true
    }
    const renderReset = needsReset || hasEverReset
    if (renderReset && ResetPresence) {
      content = <ResetPresence disabled={!needsReset}>{content}</ResetPresence>
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`create-element`

    if (
      process.env.THESTRALUI_TARGET === 'web' &&
      conditionalStates?.has('focus-within')
    ) {
      content = (
        <ComponentContext.Provider
          {...componentContext}
          setParentFocusState={setStateShallow}
        >
          {content}
        </ComponentContext.Provider>
      )
    }

    // Removing the last boundary must not replace the subtree. Outside a
    // group, allGroupContexts is the inherited value and introduces no scope.
    content = (
      <GroupContext.Provider value={allGroupContexts}>{content}</GroupContext.Provider>
    )

    if (process.env.THESTRALUI_TARGET === 'native') {
      const textMetrics =
        !staticConfig.isDOM &&
        !isHOC &&
        isText &&
        !(asChild && isThestralUIElement(children))
          ? splitStyles?.nativeTextMetrics
          : undefined
      const provideText =
        !!textMetrics &&
        children !== null &&
        typeof children === 'object' &&
        (!componentContext.inText ||
          textMetrics.fontSize !== componentContext.parentFontSize ||
          textMetrics.lineHeight !== componentContext.parentLineHeight ||
          animatedText !== componentContext.animatedText)
      const provideFocus = conditionalStates?.has('focus-within')
      const siblings = Array.isArray(children) && children.length > 1
      const adjacentActions = siblings && children.filter(containsAction).length > 1
      const pressAxis = adjacentActions
        ? splitStyles?.style?.flexDirection?.startsWith('row')
          ? 'row'
          : 'column'
        : undefined
      const pressGap =
        pressAxis &&
        (splitStyles?.style?.[pressAxis === 'row' ? 'columnGap' : 'rowGap'] ??
          splitStyles?.style?.gap)
      if (
        provideText ||
        provideFocus ||
        adjacentActions ||
        (componentContext.pressAxis && typeof children === 'object')
      ) {
        content = (
          <ComponentContext.Provider
            {...componentContext}
            pressAxis={pressAxis}
            pressGap={typeof pressGap === 'number' ? pressGap : undefined}
            inText={provideText || componentContext.inText}
            parentFontSize={textMetrics?.fontSize ?? componentContext.parentFontSize}
            parentLineHeight={
              textMetrics ? textMetrics.lineHeight : componentContext.parentLineHeight
            }
            animatedText={animatedText}
            setParentFocusState={
              provideFocus ? setStateShallow : componentContext.setParentFocusState
            }
          >
            {content}
          </ComponentContext.Provider>
        )
      }
    }

    if (
      process.env.THESTRALUI_TARGET === 'web' &&
      !asChild &&
      isText &&
      !hasTextAncestor
    ) {
      content = (
        <ComponentContext.Provider {...componentContext} inText={true}>
          {content}
        </ComponentContext.Provider>
      )
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`group-context`

    if (!isProd && process.env.NODE_ENV === 'development' && debugProp === 'visualize') {
      content = (
        <ThemeDebug themeState={themeState} themeProps={themeStateProps}>
          {content}
        </ThemeDebug>
      )
    }

    if (opaqueHost) content = getThemedChildren(content, themeState, themeStateProps)
    // Slots, render callbacks and composite hosts can read the scope themselves.
    if (!plainHost && (process.env.THESTRALUI_TARGET === 'native' || !isHOC)) {
      content = (
        <ThemeStateContext.Provider value={scopeId}>{content}</ThemeStateContext.Provider>
      )
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`themed-children`

    if (overriddenContextProps && contextForOverride) {
      const Provider = contextForOverride.Provider!

      // make sure we re-order styled context keys based on how we pass them here:
      for (const key in styledContextValue) {
        if (!(key in overriddenContextProps)) {
          overriddenContextProps[key] = styledContextValue[key]
        }
      }

      content = (
        <Provider __disableMergeDefaultValues {...overriddenContextProps}>
          {content}
        </Provider>
      )
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time)
      void time`context-override`

    // SSR style support - for non compiled styles we render them inline until client takes over
    // on client we then switch over to our global sheet insert, because rendering inline is expensive
    if (
      process.env.THESTRALUI_RUNTIME !== 'island' &&
      process.env.THESTRALUI_TARGET === 'web' &&
      startedUnhydrated &&
      splitStyles
    ) {
      content = (
        <>
          {content}
          {/* we surpress hydration warnings */}
          {!isHydrated ? getStyleTags(Object.values(splitStyles.rulesToInsert)) : null}
        </>
      )
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) void time`style-tags`

    if (!isProd && process.env.NODE_ENV === 'development') {
      if (debugProp && debugProp !== 'profile') {
        const element = typeof elementType === 'string' ? elementType : 'Component'
        const title = `render <${element} /> (${internalID}) with props`
        if (!isWeb || !isClient) {
          log(title)
          log(`state: `, state)
          if (isDevTools) {
            log('viewProps', viewProps)
          }
          log(`final styles:`)
          for (const key in splitStylesStyle) {
            log(key, splitStylesStyle[key as keyof typeof splitStylesStyle])
          }
        } else {
          console.groupCollapsed(title)
          try {
            log('viewProps', viewProps)
            log('children', content)
            if (typeof window !== 'undefined') {
              log({
                propsIn,
                props,
                attachPress,
                animationStyles,
                classNames,
                content,
                elementType,
                events,
                isAnimated,
                hasRuntimeMediaKeys,
                isStringElement,
                mediaListeningKeys,
                shouldAttach,
                noClass,
                shouldListenForMedia,
                splitStyles,
                splitStylesStyle,
                state,
                stateRef,
                staticConfig,
                styleProps,
                themeState,
                viewProps,
                willBeAnimated,
                startedUnhydrated,
              })
            }
          } catch {
            // RN can run into PayloadTooLargeError: request entity too large
          } finally {
            console.groupEnd()
          }
        }
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development' && time) {
      void time`rest`
      const timing = globalThis as typeof globalThis & { willPrint?: boolean }
      if (!timing.willPrint) {
        timing.willPrint = true
        setTimeout(() => {
          delete timing.willPrint
          time.print()
          time = null
        }, 50)
      }
    }

    return content
  }

  function notifyGroupSubscribers(
    groupContext: SingleGroupContext | null,
    groupEmitter: ComponentGroupEmitter | null,
    pseudo: PseudoGroupState
  ) {
    if (!groupContext || !groupEmitter) {
      return
    }

    const prevPseudo = groupContext.state.pseudo
    const shouldReplacePseudo =
      !prevPseudo ||
      // old/default state objects carry non-pseudo fields; replace once instead
      // of mutating the shared defaultComponentStateMounted object
      'unmounted' in prevPseudo ||
      'group' in prevPseudo ||
      'hasDynGroupChildren' in prevPseudo ||
      'transition' in prevPseudo
    const nextPseudo = shouldReplacePseudo ? {} : prevPseudo
    let didChange = shouldReplacePseudo

    for (let i = 0; i < groupPseudoKeys.length; i++) {
      const key = groupPseudoKeys[i]
      const value = pseudo[key]
      if (nextPseudo[key] !== value) {
        nextPseudo[key] = value
        didChange = true
      } else if (didChange) {
        nextPseudo[key] = value
      }
    }

    if (!didChange) {
      return
    }

    groupContext.state.pseudo = nextPseudo
    groupEmitter.emit(groupContext.state)
  }

  // let hasLogged = false

  // A driver owns its own hooks. Keep the frame for ordinary updates,
  // including disabling a transition, and create a fresh hook list on the
  // first animation or when switching hook implementations.
  const renderFrame = function FrameBoundary(
    props: Parameters<typeof useFrameInputs>[0]
  ) {
    'use no memo'
    const frame = useFrameInputs(props)
    const driver = frame.animationDriver?.isStub ? null : frame.animationDriver
    const presenceHook = driver?.usePresence
    const animationHook =
      !isHOC && frame.hasAnimationProp ? driver?.useAnimations : undefined
    const [hooks, setHooks] = React.useState({ presenceHook, animationHook, key: 0 })
    // Only an existing frame remembers a removed transition. A replacement
    // starts static if its new driver and the removal arrive in the same update.
    const animationChanged = hooks.animationHook
      ? hooks.animationHook !== driver?.useAnimations
      : !!animationHook
    if (hooks.presenceHook !== presenceHook || animationChanged) {
      setHooks({ presenceHook, animationHook, key: hooks.key + 1 })
    }
    return React.createElement(component, { key: hooks.key, frame })
  }

  res = renderFrame as any
  // Keep native host selection outside the hookful renderer. Switching the
  // prop can then mount or unmount it safely. Web uses the plain renderer.
  if (process.env.THESTRALUI_TARGET === 'native' && staticConfig.renderNative) {
    const renderNative = staticConfig.renderNative
    res = function NativeHost(props: any) {
      if (props.native) {
        const host = renderNative(props)
        if (host) return host
      }
      return React.createElement(renderFrame, props)
    } as any
  }

  // we now have avoid re-renders in many more cases so imo this is way more worth it
  // Text/Button/string taking components
  //  + react compiler can memoize children too
  res = React.memo(res) as any

  res.staticConfig = staticConfig

  // `.resolve` chains a component resolver (complete props + env -> style
  // fragment) by returning a NEW component with the resolver appended
  res.resolve = (resolver: any) => {
    const next: any = createComponent({
      ...staticConfig,
      resolvers: staticConfig.resolvers
        ? [...staticConfig.resolvers, resolver]
        : [resolver],
    })
    // carry over statics assigned after creation (styled() copies parent
    // statics onto the finished component)
    for (const key in res) {
      if (key === 'propTypes' || key in next) continue
      next[key] = (res as any)[key]
    }
    return next
  }

  if (displayName) {
    res.displayName = displayName
    ;(res as any)[componentDisplayName] = displayName
  }

  return res
}

function containerContentSize(
  layout: LayoutEvent['nativeEvent']['layout'],
  style: Record<string, any> | null | undefined
) {
  if (!style) return layout
  const edge = (
    side: 'Left' | 'Right' | 'Top' | 'Bottom',
    axis: 'Horizontal' | 'Vertical',
    logical?: 'Start' | 'End'
  ) => {
    const padding =
      (logical && style['padding' + logical]) ??
      style['padding' + side] ??
      style['padding' + axis] ??
      style.padding
    const border =
      (logical && style['border' + logical + 'Width']) ??
      style['border' + side + 'Width'] ??
      style.borderWidth
    return (Number(padding) || 0) + (Number(border) || 0)
  }
  const rtl = style.direction === 'rtl'
  return {
    ...layout,
    width: Math.max(
      0,
      layout.width -
        edge('Left', 'Horizontal', rtl ? 'End' : 'Start') -
        edge('Right', 'Horizontal', rtl ? 'Start' : 'End')
    ),
    height: Math.max(
      0,
      layout.height - edge('Top', 'Vertical') - edge('Bottom', 'Vertical')
    ),
  }
}

const fromPx = (val?: any): number => {
  if (typeof val === 'number') return val
  if (typeof val === 'string') return +val.replace('px', '')
  return 0
}

// handles all render logic - returns a new component
const getCustomRender = (
  renderProp: ViewProps['render'],
  content: ReactNode,
  viewProps: Record<string, unknown>,
  state: any
):
  | undefined
  | {
      viewProps: Record<string, any>
      elementType: any
    } => {
  // Handle render prop variants: function, JSX element, or string
  if (typeof renderProp === 'function') {
    // Render function: full control with props and state
    const out = renderProp(viewProps, { ...state, ...state.state })
    renderProp = getRenderElementForPlatform(out)
  }

  if (renderProp) {
    if (typeof renderProp === 'object' && React.isValidElement(renderProp)) {
      // JSX element: clone with merged props
      const renderElement = getRenderElementForPlatform(renderProp)
      if (renderElement) {
        const elementProps = renderProp.props as Record<string, any> | undefined
        const mergedProps = elementProps
          ? mergeRenderElementProps(elementProps, viewProps, content)
          : viewProps

        return {
          elementType: renderProp.type,
          viewProps: mergedProps,
        }
      }
    }
  }
}

// avoid passing web-only elements to native
function getRenderElementForPlatform(potential: ReactElement) {
  if (process.env.THESTRALUI_TARGET === 'native') {
    if (isHTMLElement(potential)) {
      return
    }
  }
  return potential
}

function isHTMLElement(el: ReactElement) {
  return typeof el['type'] === 'string' && el['type'][0] === el['type'][0].toLowerCase()
}
