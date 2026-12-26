declare const time: (strings: TemplateStringsArray, ...values: unknown[]) => void

import type { TextStyle as NativeTextStyle } from '@thestralui/react-native-types'
// leaf subpath on purpose, see grammarConfig
import { getTransitionResolver } from '@thestralui/animation-helpers/transitionResolver'
import { isAndroid, isClient, supportsDynamicColorIOS } from '@thestralui/constants'
import {
  needsDefaultAndroidTypeface,
  nonAnimatableStyleProps,
  stylePropsAll,
  stylePropsInput,
  stylePropsTransform,
} from '@thestralui/helpers'
import {
  addTransformValue,
  createTransformAccumulator,
  finalizeTransformAccumulator,
  getTransformPartKeys,
  grammarMaxNonPlatformDepth,
  removeTransformValue,
} from '@thestralui/style-grammar/runtime'
import { nativeFontFamily } from '../insertFont'
import { getConfig, getConfigMaybe, getFont, getSetting } from '../config'
import { isDevTools } from '../constants/isDevTools'
import { defaultComponentStateMounted } from '../defaultComponentState'
import { getVariableValue, isVariable } from '../createVariable'
import type {
  AllGroupContexts,
  AnimationDriver,
  AnimationDriverLike,
  ClassNamesObject,
  ComponentContextI,
  DebugProp,
  FontWeightValues,
  GetStyleResult,
  GetStyleState,
  NativeTextMetrics,
  RulesToInsert,
  SplitStyleProps,
  StaticConfig,
  StyleObject,
  StylePiece,
  ThestralUIComponentState,
  ThestralUIInternalConfig,
  TextStyle,
  ThemeParsed,
  TransitionProp,
  Variable,
} from '../types'
import { stylePieceSymbol } from '../types'
import {
  type AtomicSlotEntry,
  flushDirectStyles,
  registerAtomicSlot,
} from './getCSSStylesAtomic'
import { expandStyle, nativeShorthandLogicals } from './expandStyle'
import {
  classifyBorderComponents,
  nativeBorderComponents,
  splitComponents,
  startsValueFunction,
} from './borderComponents'
import { fixStyles } from './expandStyles'
import { getConfigRevisionState } from './grammarConfig'
import { mediaState as globalMediaState } from './mediaState'
import {
  type Condition,
  conditionValue,
  conditionExitFlag,
  conditionKey,
  conditionSelector,
  conditionTheme,
  conditionWrappers,
  conditionResolvedFlag,
  conditionPlatformPseudoFlag,
  setConditionUnresolved,
  commitCondition,
  conditionFromKey,
  classifyConditionalObject,
} from './styleCondition'
import {
  getComponentStyleProps,
  getStyleStaticConfig,
  type StyleStaticConfig,
} from './styleStaticConfig'
import { mergeFrontendCondition, type FrontendClassSink } from './styleFrontend'
import { nativeTextInputColorProps, normalizeNativeStyle } from './nativeStyleEngine'
import { warnOnce, warnRefusedValue } from './warnOnce'

export { getStyleStaticConfig }

import { extractValueFromDynamic, isColorStyleKey } from './getDynamicVal'
import { getDynamicEnv } from './styledDynamic'
import {
  getRulesForIdentifier,
  insertStyleRules,
  shouldInsertStyleRules,
} from './insertStyleRule'
import { log } from './log'
import { normalizeColor } from './normalizeColor'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'
import { resolveTextMetrics } from './nativeTextMetrics'
import { isThestralUIElement } from './isThestralUIElement'
import { parseNativeStyle } from './parseNativeStyle'
import { parseNativeTransform } from './parseNativeTransform'
import { containsAction } from './getPressLabel'
import { resolveNativeUnits } from './resolveNativeUnits'
import { resolveVariableValue } from './resolveVariableValue'
import { HOC_CLASSNAME_MARKER, skipProps } from './skipProps'
import { styleOriginalValues } from './styleOriginalValues'
import {
  setStyleTokenProvenance,
  type StyleDebugReceipt,
  type StyleTokenProvenance,
} from './styleProvenance'
import { THEME_REF_PREFIX } from './themeRef'
import { transformsToString } from './transformsToString'
import { isStylePiece, isStylePieceCacheable, setStylePieceCompiler } from '../style'
import { styleSlot, webStyleProperty } from './styleSlot'
import { webFlex, webShadow, writeWebTransform } from './webStyleValues'

export type {
  StyleDebugReceipt,
  StyleDebugTier,
  StyleTokenBinding,
  StyleTokenProvenance,
} from './styleProvenance'

// Metro minifies each module separately. Keep this build-time decision next to
// the branches that emit classes so an island retains only inline resolution.
const canGenerateCSS =
  process.env.THESTRALUI_TARGET === 'web' && process.env.THESTRALUI_RUNTIME !== 'island'

const isProd = process.env.NODE_ENV === 'production'

export type SplitStyles = ReturnType<typeof getSplitStyles>

// Keep the development check at each call site so production bundlers can
// discard the recording helpers even when the opt-in flag is read at runtime.
const shouldTrackStyleTokenProvenance =
  !isProd &&
  process.env.NODE_ENV === 'development' &&
  process.env.THESTRALUI_ENABLE_STYLE_TOKEN_PROVENANCE === '1'
export type SplitStyleResult = ReturnType<typeof getSplitStyles>

// note: we intentionally don't cache conf at module level here
// because createThestralUI may be called multiple times (HMR, tests)
// and getConfig() already has its own caching

export type StyleSplitter = (
  props: { [key: string]: any },
  staticConfig: StaticConfig,
  theme: ThemeParsed,
  themeName: string,
  componentState: ThestralUIComponentState,
  styleProps: SplitStyleProps,
  parentSplitStyles?: GetStyleResult | null,
  context?: ComponentContextI,
  groupContext?: AllGroupContexts | null,
  // web-only
  elementType?: string,
  startedUnhydrated?: boolean,
  debug?: DebugProp,
  // resolved animation driver (respects animatedBy prop)
  animationDriver?: AnimationDriverLike | null,
  styleStaticConfig?: StyleStaticConfig
) => null | GetStyleResult

type StylePass = any[]

const passClassName = 20
const passShouldDoClasses = 21
const passContainerValue = 22
const passContainerName = 23
const passContainerType = 24
const passFrontendGroup = 25
const passFrontendContainer = 26
const passFrontendContainerType = 27
const passSourceLayer = 28
const passParentCursor = 29
const passMapSourceKey = 30
const passVariantOutput = 31

const passFlags = 13

// style contribution precedence tiers (ownsSourceLayer): a higher tier's
// unconditional value replaces a lower tier's for the same property, equal
// tiers are last-wins, conditional values layer over lower tiers instead
const sourceLayerBase = 0
const sourceLayerVariant = 1
const sourceLayerResolver = 2
const sourceLayerProps = 3
const sourceLayerStyle = 4

const passNoSkipFlag = 1
const passDisableShorthandsFlag = 2
const passNoExpandFlag = 4
const passNoMergeFlag = 8
const passHocFlag = 16
const passTextFlag = 32
const passInputFlag = 64
const passAsChildStyleFlag = 128

function isRemovedVendorStyleProp(property: string) {
  return /^(Webkit|Moz|ms)[A-Z]/.test(property) && !(property in stylePropsAll)
}

// exported so the compiler applies the SAME host-validity decision when it
// flattens: a style-shaped key that fails this check must be dropped with a
// diagnostic, never kept as a DOM attribute (one predicate, two hosts)
export function isValidStyleKey(key: string, validStyles: Record<string, boolean>) {
  return key in validStyles
}

function effectiveLifecycleKeys(keys?: Set<string>) {
  if (!keys) return
  const out = new Set<string>()
  for (const key of keys) {
    out.add(
      key === '--t-x' || key === '--t-y'
        ? 'translate'
        : key === '--t-scale-x' || key === '--t-scale-y'
          ? 'scale'
          : key
    )
  }
  return out
}

const nativeWebRoles: Record<string, string | null> = {
  adjustable: 'slider',
  header: 'heading',
  image: 'img',
  imagebutton: 'button',
  keyboardkey: null,
  none: 'presentation',
  summary: 'region',
  tabbar: 'tablist',
  text: null,
  togglebutton: 'button',
}

function contributeProp(
  pass: StylePass,
  keyOg: string,
  valOg: any,
  originalOg = valOg,
  disabled = false
) {
  const [
    styleState,
    conf,
    props,
    viewProps,
    ,
    validStyles,
    neverSkipProps,
    variants,
    inlineProps,
    parentVariants,
    styleFrontend,
    styledContext,
    styledContextKeys,
    flags,
    debug,
    ,
    ,
    driverAnimations,
    driverOutputStyle,
    elementType,
  ] = pass
  const noSkip = Boolean(flags & passNoSkipFlag)
  const disableExpandShorthands = Boolean(flags & passDisableShorthandsFlag)
  const noExpand = Boolean(flags & passNoExpandFlag)
  const noMergeStyle = Boolean(flags & passNoMergeFlag)
  const isHOC = Boolean(flags & passHocFlag)
  const isText = Boolean(flags & passTextFlag)
  const isInput = Boolean(flags & passInputFlag)
  const shorthands: Record<string, string> = conf.shorthands
  const shouldSkipDirectProps = !noSkip && !isHOC
  const shouldCheckSkipProps = !noSkip
  const asChildExceptStyleLike = Boolean(flags & passAsChildStyleFlag)
  const isTextOrInput = isText || isInput
  let keyInit = keyOg
  let valInit = valOg

  if (keyInit === 'children') {
    viewProps[keyInit] = valInit
    return
  }

  if (keyInit === 'ref') {
    // ref is composed and assigned explicitly onto viewProps in createComponent;
    // never forward the incoming ref through the style split onto the host element
    return
  }

  // native: data-* attributes never become native props (they're stripped
  // further down anyway), and the compiler-emitted data-disable-theme/-media
  // flags are already consumed in createComponent. skip them before any per-prop
  // work so they don't pay the isValidStyleKey + handling cost on the hot path.
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    keyInit[0] === 'd' &&
    keyInit.startsWith('data-')
  ) {
    return
  }

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`before-prop-${keyInit}`
  }

  if (!isProd && process.env.NODE_ENV === 'test' && keyInit === 'jestAnimatedStyle') {
    return
  }

  // normalize shorthands up front
  if (!disableExpandShorthands) {
    if (keyInit in shorthands) {
      keyInit = shorthands[keyInit]
    }
  }

  if (keyInit === 'className') {
    if (pass[passParentCursor]) {
      if (process.env.THESTRALUI_TARGET === 'web' && typeof valInit === 'string') {
        pass[passClassName] = `${pass[passClassName]} ${valInit}`.trim()
      }
      return
    }
    if (
      typeof valInit === 'string' &&
      valInit &&
      (process.env.THESTRALUI_TARGET === 'web' || styleFrontend?.resolveClassName)
    ) {
      if (noMergeStyle) {
        viewProps.className = valInit
        return
      }
      const resolveClassName = styleFrontend?.resolveClassName
      // composed utilities (ring width + ring color -> one boxShadow) arrive as
      // `__`-prefixed keys the frontend folds together after the walk. only
      // allocates when a class actually emits one.
      let composedProps: Record<string, any> | null = null
      const sink: FrontendClassSink = (entry) => {
        const property = entry[0]
        const condition = entry[2]
        if (property.charCodeAt(0) === 95 && property.charCodeAt(1) === 95) {
          composedProps ||= {}
          composedProps[property] = mergeFrontendCondition(
            composedProps[property],
            entry[1],
            condition
          )
          return
        }
        if (condition !== undefined) {
          if (isValidStyleKey(property, validStyles)) {
            contributeValue(styleState, property, entry[1], undefined, false, condition)
          } else if (!isProd && process.env.NODE_ENV === 'development') {
            console.warn(
              `[thestralui] "${property}" is not a valid style on this component; the frontend value is dropped.`
            )
          }
          return
        }
        if (property === 'group') pass[passFrontendGroup] = entry[1]
        else if (property === 'container') pass[passFrontendContainer] = entry[1]
        else if (property === 'containerType') {
          pass[passFrontendContainerType] = entry[1]
        }
        contributeProp(pass, property, entry[1])
      }
      let start = 0
      for (let index = 0; index <= valInit.length; index++) {
        if (index !== valInit.length && valInit.charCodeAt(index) > 32) continue
        if (index === start) {
          start = index + 1
          continue
        }
        const candidate = valInit.slice(start, index)
        const preserveRaw = resolveClassName
          ? resolveClassName(candidate, conf, sink)
          : true
        if (preserveRaw === null) {
          if (!isProd && process.env.NODE_ENV === 'development') {
            warnOnce(
              `[thestralui] frontend candidate "${candidate}" is unavailable on this platform and was dropped.`
            )
          }
        } else if (preserveRaw) {
          // A styled wrapper also forwards its host, font and group markers
          // through className. Only a caller's own class opts into app CSS.
          if (
            process.env.THESTRALUI_TARGET === 'web' &&
            pass[passSourceLayer] === sourceLayerProps &&
            valInit !==
              (styleState as DirectState).flatStyleStaticConfig?.defaultProps
                ?.className &&
            candidate !== 'is_View' &&
            candidate !== 'is_Text' &&
            candidate !== 'is_DOM' &&
            !candidate.startsWith('font_') &&
            !candidate.startsWith('t_group_')
          ) {
            ;(styleState as DirectState).flatConsumerClass = true
          }
          pass[passClassName] = pass[passClassName]
            ? `${pass[passClassName]} ${candidate}`
            : candidate
          if (resolveClassName) {
            if (pass[passShouldDoClasses]) {
              completeResolvedStyles(styleState)
              flushDirectStyles(styleState, true)
            }
            pass[passShouldDoClasses] = false
            styleState.flatShouldDoClasses = false
          }
        }
        start = index + 1
      }
      if (composedProps) {
        // contributed at the className's own authored position, so composing a
        // ring never moves an unrelated property to another precedence tier
        const composed = styleFrontend!.compose?.(composedProps)
        for (const property in composed) {
          contributeProp(pass, property, composed[property])
        }
      }
    }
    return
  }

  if (keyInit === HOC_CLASSNAME_MARKER) {
    if (valInit) {
      const [hocClassNames, hocSlots, fromSlot] = valInit as HOCClassNames
      const direct = styleState as DirectState
      const layers = (direct.flatPropertyLayers ||= new Map())
      for (const property in hocClassNames) {
        if (hocSlots?.has(property)) continue
        if (fromSlot && (layers.get(property) ?? 0) >= sourceLayerProps) continue
        clearDirectStyle(styleState, property)
        styleState.classNames[property] = hocClassNames[property]
        layers.set(property, fromSlot ? sourceLayerResolver : pass[passSourceLayer])
      }
      // a slot class (flex, border, padding...) covers several properties, so
      // the outer styled's entries merge per property with this frame's own
      // slot instead of replacing it: styled(Hoc, { flexWrap }) keeps the
      // frame's flexDirection
      if (hocSlots) {
        const slots = (direct.flatSlots ||= new Map())
        const markerLayer = pass[passSourceLayer]
        for (const [slot, entries] of hocSlots) {
          for (const entry of entries) {
            // the outer component already resolved its own tiers, so its styled
            // definition (base/variant/resolver) arrives here as one tier above
            // this frame's own definition but below the props this frame passes
            // itself. otherwise a skin's size resolver outranks the corner
            // zeroing a Group injects as props (Tabs inside a Group)
            pass[passSourceLayer] = fromSlot
              ? sourceLayerResolver
              : Math.max(entry[7]! >> 5, sourceLayerResolver)
            if (!ownsSourceLayer(styleState, entry[0], !!entry[2])) continue
            if (
              !isHOC &&
              styleState.styleProps.isAnimated &&
              (slot === 'transition' || entry[8]) &&
              !(entry[0] in nonAnimatableStyleProps)
            ) {
              // the host owns lifecycle destinations and their transition.
              const property =
                entry[0] === '--t-x'
                  ? 'x'
                  : entry[0] === '--t-y'
                    ? 'y'
                    : entry[0] === '--t-scale-x'
                      ? 'scaleX'
                      : entry[0] === '--t-scale-y'
                        ? 'scaleY'
                        : entry[0]
              const value =
                styleState.animationDriver?.inputStyle === 'value' ? entry[6] : entry[1]
              if (entry[3])
                contributeValue(styleState, property, value, entry[6], false, entry[3])
              else emitValue(styleState, property, value, null, entry[6], false)
            } else {
              writeStyleSlot(slots, slot, [...entry], pass[passSourceLayer])
            }
          }
        }
        pass[passSourceLayer] = markerLayer
      }
    }
    return
  }

  if (keyInit === 'style') {
    if (!valInit) return
    if (noMergeStyle) {
      viewProps.style = valInit
      return
    }
    const layerBeforeStyle = pass[passSourceLayer]
    pass[passSourceLayer] = sourceLayerStyle
    const isArray = Array.isArray(valInit)
    const length = isArray ? valInit.length : 1
    for (let index = 0; index < length; index++) {
      const style = isArray ? valInit[index] : valInit
      if (!style) continue
      if (Array.isArray(style)) {
        contributeProp(pass, 'style', style)
        continue
      }
      if (isStylePiece(style)) {
        if (
          canGenerateCSS &&
          styleState.flatShouldDoClasses &&
          applyStylePieceClasses(styleState, style, sourceLayerStyle)
        ) {
          continue
        }
        const resolvedPiece: Record<string, unknown> = resolveStylePiece(
          styleState,
          style
        )
        const pieceOriginals =
          process.env.NODE_ENV === 'development' && shouldTrackStyleTokenProvenance
            ? styleOriginalValues.get(style[stylePieceSymbol].styleObject)
            : undefined
        for (const key in resolvedPiece) {
          if (resolvedPiece[key] == null) continue
          contributeValue(styleState, key, resolvedPiece[key], pieceOriginals?.[key])
        }
        continue
      }
      const styleOriginals =
        process.env.NODE_ENV === 'development' && shouldTrackStyleTokenProvenance
          ? styleOriginalValues.get(style)
          : undefined
      for (const authoredKey in style) {
        const value = style[authoredKey]
        if (value == null) continue
        // style objects and pieces take the same shorthands as props
        const key = disableExpandShorthands
          ? authoredKey
          : shorthands[authoredKey] || authoredKey
        if (
          process.env.THESTRALUI_TARGET === 'native' &&
          isText &&
          (key === 'textOverflow' || key === 'userSelect')
        ) {
          contributeProp(pass, key, value)
          continue
        }
        const nativeFontSource =
          process.env.THESTRALUI_TARGET === 'native' && key === 'fontFamily'
            ? styleOriginalValues.get(style)?.fontFamily
            : undefined
        // the style prop is the inline style attribute, as in react: a plain
        // value never becomes an atomic class, so element.style reads it back
        // and it can change every frame without inserting a rule. a value that
        // carries conditions can only exist as css, so those still compile
        let inline = !styleState.styleProps.stylePieceEntries
        if (process.env.THESTRALUI_TARGET === 'web') {
          if (key === 'containerName') {
            pass[passContainerName] = value
            inline = false
          } else if (key === 'containerType') {
            pass[passContainerType] = value
            inline = false
          }
        }
        if (inline && nativeFontSource === undefined) {
          if (typeof value === 'string') {
            const [segments] = getConfigRevisionState(conf).parseFlatValue(value)
            for (let index = 4; index < segments.length; index += 5) {
              if (!(segments[index] & 1)) {
                inline = false
                break
              }
            }
          } else if (
            value &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            !isVariable(value) &&
            classifyConditionalObject(value, styleState) !== 0
          ) {
            inline = false
          }
        }
        ;(styleState as DirectState).flatInlineStyleProp = inline
        if (nativeFontSource !== undefined) {
          emitProperty(styleState, key, value, null, nativeFontSource, false)
        } else {
          contributeValue(styleState, key, value, styleOriginals?.[authoredKey])
        }
        ;(styleState as DirectState).flatInlineStyleProp = false
      }
    }
    pass[passSourceLayer] = layerBeforeStyle
    return
  }

  if (!isProd && process.env.NODE_ENV === 'development') {
    if (
      !isValidStyleKey(keyInit, validStyles) &&
      (keyInit === 'animation' || !(keyInit in stylePropsAll)) &&
      (!variants || !(keyInit in variants))
    ) {
      let replacement: string | undefined
      if (keyInit === 'animation') replacement = 'transition='
      else if (keyInit === 'hoverStyle') replacement = 'hover: clause'
      else if (keyInit === 'pressStyle') replacement = 'press: clause'
      else if (keyInit === 'focusStyle') replacement = 'focus: clause'
      else if (keyInit === 'enterStyle') replacement = 'enter: clause'
      else if (keyInit === 'exitStyle') replacement = 'exit: clause'
      else if (keyInit.charCodeAt(0) === 36 && keyInit.length > 1) {
        replacement = `${keyInit.slice(1)}: clause`
      }
      if (replacement) {
        warnOnce(
          `v2-prop:${keyInit}`,
          `prop "${keyInit}" was removed in v3; use ${replacement}`
        )
      }
    }
  }

  if (process.env.THESTRALUI_TARGET === 'native' && isText && keyInit === 'dir') {
    if (valInit === 'ltr' || valInit === 'rtl' || valInit === 'auto')
      contributeValue(styleState, 'writingDirection', valInit)
    return
  }
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    isText &&
    !isInput &&
    keyInit === 'selectionColor'
  ) {
    if (!asChildExceptStyleLike && valInit != null)
      viewProps.selectionColor = resolveValue(styleState, 'color', valInit)
    return
  }
  const isNativeInputColor =
    process.env.THESTRALUI_TARGET === 'native' &&
    isInput &&
    keyInit in nativeTextInputColorProps

  // keyInit === 'style' is handled in skipProps
  if (
    !isNativeInputColor &&
    keyInit in skipProps &&
    shouldSkipDirectProps &&
    !neverSkipProps?.[keyInit]
  ) {
    if (process.env.THESTRALUI_TARGET === 'web' && keyInit === 'container') {
      pass[passContainerValue] = valInit
    }
    if (keyInit === 'transition' && typeof valInit === 'string') {
      if (process.env.THESTRALUI_TARGET === 'native') return
      // the same grammar the compiler uses, so a value never means one thing
      // here and another there. a transition made only of css timings needs no
      // driver and falls through to the ordinary style path, and a bundle with
      // no driver in it has no resolver because it has no presets to resolve.
      const transitions = getTransitionResolver()
      const resolved = transitions?.resolve(valInit, { animations: driverAnimations })
      if (resolved?.fused) {
        if (driverOutputStyle === 'css' && process.env.IS_STATIC === 'is_static') {
          // css output needs no runtime component: springs lower to a
          // `linear()` easing, so the compiler can keep flattening.
          valInit = transitions!.toCSS(resolved) ?? valInit
        } else {
          // animation drivers consume the authored value directly
          return
        }
      }
    } else {
      return
    }
  }

  let isValidStyleKeyInit = isValidStyleKey(keyInit, validStyles)

  // this is all for partially optimized (not flattened)... maybe worth removing?
  if (process.env.THESTRALUI_TARGET === 'web') {
    // standard data attributes are view props, never styles or styled-context
    // values. Context providers receive arbitrary JSX attributes, so handle
    // these before a provider value can make the key look style-like.
    if (keyInit.startsWith('data-')) {
      viewProps[keyInit] = valInit
      return
    }
  }

  if (process.env.THESTRALUI_TARGET === 'native') {
    // React Native passes this directly to accessibilityState.disabled.
    if (keyInit === 'aria-disabled' && typeof valInit === 'string') {
      viewProps['aria-disabled'] = valInit === 'true'
      return
    }
    // React Native maps aria-live on View. Its Android Text host accepts only
    // accessibilityLiveRegion, so translate before the text reaches that host.
    if (isAndroid && isText && keyInit === 'aria-live') {
      viewProps.accessibilityLiveRegion = valInit === 'off' ? 'none' : valInit
      return
    }
    // Project text-only style clauses through the same active condition
    // selection as native variants, including object-form conditions.
    if (
      isText &&
      (keyInit === 'textOverflow' ||
        keyInit === 'userSelect' ||
        keyInit === 'numberOfLines')
    ) {
      if (asChildExceptStyleLike) return
      const parent = pass[passParentCursor] as Condition | null
      let active: unknown
      let priority = -1
      const choose = (value: unknown, cursor: unknown) => {
        const score = cursor ? (cursor as Condition)[conditionValue] : 0
        if (cursor && (!(score & conditionResolvedFlag) || !(score & 1))) return
        if (score >= priority) {
          active = value
          priority = score
        }
      }
      if (!walkConditionalValue(styleState, keyInit, valInit, parent, choose))
        choose(valInit, parent)
      if (active == null) return
      if (keyInit === 'userSelect') {
        viewProps.selectable = active !== 'none'
      } else if (keyInit === 'numberOfLines') {
        const limit = Number(active)
        if (Number.isInteger(limit) && limit >= 0) viewProps.numberOfLines = limit
      } else if (active === 'ellipsis') {
        viewProps.numberOfLines ??= 1
        viewProps.ellipsizeMode ??= 'tail'
      }
      return
    }
    if (keyInit === 'userSelect') return
    if (!isValidStyleKeyInit) {
      if (keyInit === 'textOverflow' || keyInit.startsWith('data-')) {
        return
      }
    }
  }

  // variants hold styles and aria/data attributes (data- is handled above),
  // which flatten to the same attribute. anything else a variant sets (a
  // theme, a handler, a prop for the wrapped component) is dropped, so a
  // variant means the same flattened or not
  if (
    pass[passVariantOutput] &&
    !isValidStyleKeyInit &&
    !keyInit.startsWith('aria-') &&
    !(keyInit in stylePropsAll) &&
    !(keyInit in skipProps) &&
    !(variants && keyInit in variants) &&
    !(parentVariants && keyInit in parentVariants) &&
    !styledContextKeys?.has(keyInit) &&
    !(styledContext && keyInit in styledContext)
  ) {
    if (!isProd && process.env.NODE_ENV === 'development') {
      warnOnce(
        `variant-non-style:${keyInit}`,
        `a variant set "${keyInit}", which is not a style. Variants hold styles and aria/data attributes only: set "${keyInit}" on the component one level up.`
      )
    }
    return
  }

  if (process.env.THESTRALUI_TARGET === 'web') {
    if (!noExpand) {
      // map the React Native-shaped public prop surface onto DOM attributes in
      // this pass so prop processing stays single-loop

      if (keyInit === 'disabled' && valInit === true) {
        viewProps['aria-disabled'] = true
        // isInput: Input/TextArea wrap the real <input>/<textarea> in a styled HOC, so
        // elementType is the wrapper here - forward disabled down or it never reaches it
        if (
          isInput ||
          elementType === 'button' ||
          elementType === 'form' ||
          elementType === 'fieldset' ||
          elementType === 'input' ||
          elementType === 'select' ||
          elementType === 'textarea'
        ) {
          viewProps.disabled = true
        }
        if (!variants?.disabled && !isHOC) {
          return
        }
      }

      // Ellipsis is the one-line shorthand. An explicit line limit owns
      // wrapping and clipping in both prop orders, as on native Text.
      if (isText && keyInit === 'ellipsis' && props.numberOfLines != null) return
      if (!isHOC && keyInit === 'nativeID') {
        viewProps.id ??= valInit
        return
      }
      if (!isHOC && keyInit === 'accessible') return
      if (!isHOC && keyInit === 'accessibilityHint') {
        // A hint is plain text. aria-describedby is reserved for ID references.
        viewProps['aria-description'] ??= valInit
        return
      }
      if (!isHOC && keyInit === 'accessibilityValue') {
        for (const part of ['min', 'max', 'now', 'text'] as const) {
          if (valInit?.[part] != null) viewProps['aria-value' + part] ??= valInit[part]
        }
        return
      }
      if (
        !isHOC &&
        (keyInit === 'accessibilityElementsHidden' ||
          keyInit === 'importantForAccessibility')
      ) {
        if (valInit === true || valInit === 'no-hide-descendants')
          viewProps['aria-hidden'] ??= true
        return
      }
      if (!isHOC && keyInit === 'accessibilityLabel') {
        viewProps['aria-label'] ??= valInit
        return
      }
      if (!isHOC && keyInit === 'accessibilityLabelledBy') {
        viewProps['aria-labelledby'] ??= Array.isArray(valInit)
          ? valInit.join(' ')
          : valInit
        return
      }
      if (!isHOC && keyInit === 'accessibilityRole') {
        viewProps.role ??= Object.hasOwn(nativeWebRoles, valInit)
          ? nativeWebRoles[valInit]
          : valInit
        return
      }
      if (!isHOC && keyInit === 'accessibilityLiveRegion') {
        viewProps['aria-live'] ??= valInit === 'none' ? 'off' : valInit
        return
      }
      if (!isHOC && keyInit === 'accessibilityState') {
        // State is expressed by the final host. A slotted tab can be
        // pressable without becoming a toggle button.
        const target = props.asChild ? props.children : props.render
        const host =
          target && typeof target === 'object' && 'props' in target
            ? (target.props as { role?: string; accessibilityRole?: string })
            : undefined
        const role =
          host?.role ?? host?.accessibilityRole ?? props.role ?? props.accessibilityRole
        const toggle = role === 'togglebutton'
        const button =
          role === 'button' ||
          toggle ||
          (!role && (props.onPress || elementType === 'button'))
        for (const state of [
          'busy',
          'checked',
          'disabled',
          'expanded',
          'selected',
        ] as const) {
          if (valInit?.[state] == null) continue
          const pressed =
            (state === 'selected' && button) || (state === 'checked' && toggle)
          const name = pressed ? 'aria-pressed' : `aria-${state}`
          viewProps[name] ??= valInit[state]
        }
        return
      }

      if (keyInit === 'testID') {
        viewProps['data-testid'] = valInit
        return
      }

      if (keyInit === 'id') {
        viewProps.id = valInit
        return
      }
    }
  }

  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    isValidStyleKeyInit &&
    valInit == null &&
    keyOg in props
  ) {
    clearDirectStyle(styleState, keyInit)
    if (styledContextKeys?.has(keyInit)) {
      ;(styleState.overriddenContextProps ||= {})[keyInit] = valInit
    }
    return
  }

  let isVariant = !isValidStyleKeyInit && variants && keyInit in variants

  const isStyleProp = isValidStyleKeyInit || (isVariant && !noExpand)

  if (isStyleProp && asChildExceptStyleLike) {
    return
  }

  const shouldPassProp =
    (!isStyleProp && isHOC) ||
    // disabled also controls the inner component's behavior, beyond its skin.
    (isHOC && keyInit === 'disabled') ||
    // is in parent variants
    (parentVariants && keyInit in parentVariants) ||
    inlineProps?.has(keyInit)

  const isHOCShouldPassThrough = isHOC && keyInit in skipProps

  const shouldPassThrough = shouldPassProp || isHOCShouldPassThrough

  if (!isProd && process.env.NODE_ENV === 'development' && debug === 'verbose') {
    // console.groupEnd() // react native was not nesting right
    console.groupCollapsed(
      `  🔑 ${keyOg}${
        keyInit !== keyOg ? ` (shorthand for ${keyInit})` : ''
      } ${shouldPassThrough ? '(pass)' : ''}`
    )
    log({ isVariant, valInit, shouldPassProp })
    if (isClient) {
      log({
        variants,
        variant: variants?.[keyInit],
        isVariant,
        isHOCShouldPassThrough,
        parentStaticConfig: pass[15],
      })
    }
  }

  if (shouldPassThrough) {
    // delete first so wrapped components enumerate the replacement at its authored position
    if (keyInit in viewProps) delete viewProps[keyInit]
    viewProps[keyInit] = valInit

    if (!isProd && process.env.NODE_ENV === 'development' && debug === 'verbose') {
      console.groupEnd()
    }

    // a styled child can pass through a parent variant and define the same key
    // itself, so keep applying its own definition when the variants differ
    if (!isVariant) {
      return
    }
  }

  // after shouldPassThrough
  if (!isNativeInputColor && shouldCheckSkipProps && !neverSkipProps?.[keyInit]) {
    if (
      keyInit in skipProps &&
      // a plain-css transition is a style, not a driver prop, so it must not be
      // skipped here. same test as above: only a preset or spring needs a driver
      !(
        keyInit === 'transition' &&
        typeof valInit === 'string' &&
        !getTransitionResolver()?.resolve(valInit, { animations: driverAnimations }).fused
      )
    ) {
      if (!isProd && process.env.NODE_ENV === 'development' && debug === 'verbose') {
        console.groupEnd()
      }
      return
    }
  }

  // we sort of have to update fontFamily all the time: before variants run, after each variant
  if (isTextOrInput) {
    if (
      valInit &&
      (keyInit === 'fontFamily' || keyInit === shorthands['fontFamily']) &&
      valInit in conf.fontsParsed
    ) {
      styleState.fontFamily = valInit
    }
  }

  // ordinary host styles scan and emit directly
  if (
    isValidStyleKeyInit &&
    valInit != null &&
    !(process.env.THESTRALUI_TARGET === 'native' && valInit === 'unset') &&
    !(variants && keyInit in variants) &&
    !(styledContextKeys?.has(keyInit) || (styledContext && keyInit in styledContext))
  ) {
    contributeValue(styleState, keyInit, valInit, originalOg)
    return
  }

  if (variants && keyInit in variants && !noExpand && !disabled) {
    const previousLayer = pass[passSourceLayer]
    pass[passSourceLayer] = previousLayer ? sourceLayerVariant : sourceLayerBase
    pass[passMapSourceKey] = keyInit
    const variantConfig = (styleState as DirectState).flatStyleStaticConfig!
    variantConfig.variantStyleResolver?.(
      styleState,
      variantConfig.variants,
      keyInit,
      valInit,
      keyInit,
      pass[passParentCursor]
    )
    pass[passSourceLayer] = previousLayer
    return
  }

  const isStyledContextProp =
    !isHOC &&
    (styledContextKeys?.has(keyInit) || (styledContext && keyInit in styledContext))
  if (isStyledContextProp) {
    ;(styleState.overriddenContextProps ||= {})[keyInit] = originalOg
    ;(styleState.originalContextPropValues ||= {})[keyInit] = originalOg
  }
  const isHostStyleKey =
    isValidStyleKeyInit ||
    (process.env.THESTRALUI_TARGET === 'native' && isAndroid && keyInit === 'elevation')
  if (isHostStyleKey || isStyledContextProp) {
    if (process.env.THESTRALUI_TARGET === 'native' && valInit === 'unset') {
      const expanded = expandStyle(
        keyInit,
        valInit,
        conf.settings.styleCompat || 'react-native'
      )
      clearDirectStyle(styleState, keyInit)
      if (expanded) {
        for (let index = 0; index < expanded.length; index++) {
          clearDirectStyle(styleState, expanded[index][0])
        }
      }
    } else {
      contributeValue(
        styleState,
        keyInit,
        valInit,
        originalOg,
        !isHostStyleKey || (isStyledContextProp && typeof valInit === 'boolean')
      )
    }
    return
  }

  const condition = pass[passParentCursor] as Condition | null
  if (condition) {
    if (isHOC) {
      const previous = viewProps[keyInit]
      const transport: Record<string, unknown> =
        previous &&
        typeof previous === 'object' &&
        !Array.isArray(previous) &&
        'default' in previous
          ? (previous as Record<string, unknown>)
          : { default: previous }
      transport[condition[conditionKey]] = valInit
      viewProps[keyInit] = transport
    } else if (!isProd && process.env.NODE_ENV === 'development') {
      console.warn(
        `[thestralui] "${keyInit}" is not a valid style on this component; the conditional variant value is dropped.`
      )
    }
    return
  }

  if (keyInit in stylePropsAll || isRemovedVendorStyleProp(keyInit)) {
    // shared css authoring intentionally drops unsupported keys on native.
    if (
      !isProd &&
      process.env.NODE_ENV === 'development' &&
      process.env.THESTRALUI_TARGET === 'web'
    ) {
      console.warn(
        `[thestralui] "${keyInit}" is a text style prop and this component is not text — it would render on neither platform. Use a Text-based component, or html.* for raw web elements.`
      )
    }
    return
  }
  viewProps[keyInit] = valInit

  if (!isProd && process.env.NODE_ENV === 'development' && debug === 'verbose') {
    try {
      log(` ✔️ expand complete`, keyInit)
      log('style', { ...styleState.style })
      log('viewProps', { ...viewProps })
      log('transforms', styleState.transformAccumulator)
    } catch {
      // RN can run into PayloadTooLargeError: request entity too large
    }
    console.groupEnd()
  }
} // end prop contribution

export const getSplitStyles: StyleSplitter = (
  props,
  staticConfig,
  theme,
  themeName,
  componentState,
  styleProps,
  parentSplitStyles,
  componentContext,
  groupContext,
  elementType,
  startedUnhydrated,
  debug,
  animationDriver,
  styleStaticConfig
) => {
  const conf = getConfig()
  styleStaticConfig ||= getStyleStaticConfig(staticConfig, conf)
  // use passed animationDriver or fall back to context/config
  const driver =
    animationDriver ||
    componentContext?.animationDriver ||
    (conf.animations as AnimationDriverLike)
  const driverAnimations = driver?.animations
  const driverInputStyle = driver?.inputStyle
  const driverOutputStyle = driver?.outputStyle
  const resolvedDriver = driver?.isStub ? null : (driver as AnimationDriver | null)

  if (props.passThrough) {
    return null
  }

  const { shorthands }: { shorthands: Record<string, string> } = conf
  const { isHOC, isText, isInput, inlineProps, parentStaticConfig, acceptsClassName } =
    staticConfig
  const variants = styleStaticConfig.variants

  const viewProps: GetStyleResult['viewProps'] = {}
  const mediaState = styleProps.mediaState || globalMediaState

  let shouldDoClasses = canGenerateCSS && acceptsClassName && !styleProps.noClass

  const rulesToInsert: RulesToInsert =
    process.env.THESTRALUI_TARGET === 'native' ? (undefined as any) : {}
  const classNames: ClassNamesObject = {}

  // the frontend normalization partitions unclaimed styled-base
  // classes into passthroughClassName (baseStyle holds styles only). they are
  // the base's raw-interop className at the earliest forward position:
  // prepend them and flip the cascade-preserving switch so every later
  // ThestralUI contribution keeps its last-wins position inline, exactly as a
  // className prop does mid-loop
  const staticPassthroughClassName =
    process.env.THESTRALUI_TARGET === 'web'
      ? styleStaticConfig.passthroughClassName || ''
      : ''
  let className = staticPassthroughClassName
  if (staticPassthroughClassName) {
    shouldDoClasses = false
  }
  const validStyles = getComponentStyleProps(staticConfig)

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`split-styles-setup`
  }

  /**
   * Not the biggest fan of creating an object but it is a nice API
   */
  const styleState: GetStyleState = {
    classNames,
    conf,
    props,
    styleProps,
    componentState,
    staticConfig,
    style: null,
    theme,
    viewProps,
    context: componentContext,
    debug,
    flatRulesToInsert: rulesToInsert,
    flatShouldDoClasses: shouldDoClasses,
    flatThemeName: themeName,
    flatMediaState: mediaState,
    flatGroupContext: groupContext,
    // resolved animation driver (respects animatedBy prop)
    animationDriver: resolvedDriver,
  }
  ;(styleState as DirectState).flatStyleStaticConfig = styleStaticConfig

  // native style stability: if the caller gave us the previous render's style
  // object we track it so the per-key merge can compare inline and skip the
  // object allocation when nothing changed
  if (process.env.THESTRALUI_TARGET === 'native') {
    const prev = styleProps.prevStyle
    if (prev) {
      ;(styleState as DirectState).flatPrevStyle = prev
      ;(styleState as DirectState).flatStyleChanged = false
      ;(styleState as DirectState).flatStyleKeyCount = 0
    }
  }

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`style-state`
  }

  if (
    !isProd &&
    process.env.NODE_ENV === 'development' &&
    debug === 'verbose' &&
    isClient
  ) {
    if (isDevTools) {
      console.groupCollapsed('🔹 getSplitStyles 👇')
      log({
        props,
        staticConfig,
        shouldDoClasses,
        styleProps,
        rulesToInsert,
        componentState,
        styleState,
        theme: { ...theme },
      })
    }
  }

  const { asChild } = props
  const { neverSkipProps } = staticConfig
  const {
    noSkip,
    disableExpandShorthands,
    noExpand,
    noMergeStyle,
    noNormalize,
    isAnimated,
    styledContext,
  } = styleProps
  const styledContextKeys = styleStaticConfig.styledContextKeys

  const styleFrontend = staticConfig.styleFrontend
  const processedProps = props
  // only variant names determine HOC forwarding; their style values resolve
  // in the renderer, so this needs no normalized style snapshot.
  const parentVariants = isHOC
    ? staticConfig.Component?.staticConfig?.variants
    : undefined
  const asChildExceptStyleLike =
    asChild === 'except-style' || asChild === 'except-style-web'
  const stylePassFlags =
    (noSkip ? passNoSkipFlag : 0) |
    (disableExpandShorthands ? passDisableShorthandsFlag : 0) |
    (noExpand ? passNoExpandFlag : 0) |
    (noMergeStyle ? passNoMergeFlag : 0) |
    (isHOC ? passHocFlag : 0) |
    (isText ? passTextFlag : 0) |
    (isInput ? passInputFlag : 0) |
    (asChildExceptStyleLike ? passAsChildStyleFlag : 0)

  const pass: StylePass = [
    styleState,
    conf,
    props,
    viewProps,
    staticConfig,
    validStyles,
    neverSkipProps,
    variants,
    inlineProps,
    parentVariants,
    styleFrontend,
    styledContext,
    styledContextKeys,
    stylePassFlags,
    debug,
    !isProd && process.env.NODE_ENV === 'development' ? parentStaticConfig : undefined,
    undefined,
    driverAnimations,
    driverOutputStyle,
    elementType,
    className,
    shouldDoClasses,
    undefined,
    process.env.THESTRALUI_TARGET === 'web' ? processedProps.containerName : undefined,
    process.env.THESTRALUI_TARGET === 'web' ? processedProps.containerType : undefined,
  ]
  ;(styleState as DirectState).flatPass = pass

  // base styles precede call-site props so the last authored contribution wins
  const baseStyle = styleStaticConfig.baseStyle
  const baseVariantProps = styleStaticConfig.baseVariantProps
  const appliesBaseStyle = baseStyle && !processedProps.asChild
  pass[passSourceLayer] = sourceLayerBase
  let appliedBaseStylePieces: Set<StylePiece> | undefined
  if (appliesBaseStyle && baseVariantProps) {
    // a defaulted variant the caller replaced keeps the default's authored
    // position (so a later styled override of its outputs still wins), but the
    // caller's value becomes authoritative for that variant key: any DEFAULT
    // variant's nested re-assignment of it is suppressed in emitVariantStyle
    const authored = (styleProps as SplitStyleProps & { authoredProps?: object })
      .authoredProps
    let callerKeys: Set<string> | undefined
    for (const key in baseVariantProps) {
      if (
        Object.hasOwn(processedProps, key) &&
        (processedProps[key] !== baseVariantProps[key] ||
          (authored && Object.hasOwn(authored, key)))
      ) {
        ;(callerKeys ||= new Set()).add(key)
      }
    }
    ;(styleState as DirectState).flatCallerVariantKeys = callerKeys
  }
  if (appliesBaseStyle) {
    for (const key in baseStyle) {
      const baseValue =
        baseVariantProps &&
        Object.hasOwn(baseVariantProps, key) &&
        Object.hasOwn(processedProps, key)
          ? processedProps[key]
          : baseStyle[key]
      const expandedKey = shorthands[key] || key
      // Precompiled base pieces bypass contributeProp, but font-aware dynamics
      // and resolvers still need the same active-family state that the ordinary
      // base walk establishes before they execute.
      if (
        (isText || isInput) &&
        baseValue &&
        expandedKey === 'fontFamily' &&
        baseValue in conf.fontsParsed
      ) {
        styleState.fontFamily = baseValue
      }
      // Font-aware variants run before the call-site style pass. Resolve
      // their metrics against the authored family from the outset.
      if (
        process.env.THESTRALUI_TARGET === 'native' &&
        isText &&
        baseVariantProps &&
        Object.hasOwn(baseVariantProps, key) &&
        typeof processedProps.fontFamily === 'string'
      ) {
        const family = processedProps.fontFamily.replace(/^\$/, '')
        if (Object.hasOwn(conf.fontsParsed, family)) styleState.fontFamily = family
      }
      const piece = styleStaticConfig.baseStylePieces?.[key]
      if (piece && canGenerateCSS && styleState.flatShouldDoClasses) {
        if (!appliedBaseStylePieces?.has(piece)) {
          if (applyStylePieceClasses(styleState, piece, sourceLayerBase)) {
            ;(appliedBaseStylePieces ||= new Set()).add(piece)
          }
        }
        if (appliedBaseStylePieces?.has(piece)) continue
      }
      contributeProp(pass, key, baseValue)
    }
  }
  pass[passSourceLayer] = sourceLayerProps
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    isText &&
    typeof processedProps.fontFamily === 'string'
  ) {
    const family = processedProps.fontFamily.replace(/^\$/, '')
    if (Object.hasOwn(conf.fontsParsed, family)) styleState.fontFamily = family
  }
  for (const key in processedProps) {
    if (appliesBaseStyle && baseVariantProps && Object.hasOwn(baseVariantProps, key)) {
      continue
    }
    contributeProp(pass, key, processedProps[key])
  }

  // component resolvers (`.resolve`): parent-first, full merged props, style
  // fragment output. contributed above variants, below call-site props, so a
  // later resolver in the chain wins within the tier
  const resolvers = staticConfig.resolvers
  if (resolvers && !noExpand) {
    const prevSourceLayer = pass[passSourceLayer]
    pass[passSourceLayer] = sourceLayerResolver
    const flagsBefore = pass[passFlags]
    // resolver output is styles only: never re-enter variant dispatch
    pass[passFlags] = flagsBefore | passNoExpandFlag
    const env = getDynamicEnv(styleState)
    for (let index = 0; index < resolvers.length; index++) {
      const resolved = resolvers[index](processedProps, env)
      if (resolved) {
        for (const key in resolved) {
          if (resolved[key] == null) continue
          contributeProp(pass, key, resolved[key])
        }
      }
    }
    pass[passFlags] = flagsBefore
    pass[passSourceLayer] = prevSourceLayer
  }

  className = pass[passClassName]
  shouldDoClasses = pass[passShouldDoClasses]
  const containerValue: boolean | string | undefined = pass[passContainerValue]
  let containerName: string | undefined = pass[passContainerName]
  let containerType: string | undefined = pass[passContainerType]
  const frontendGroup: boolean | string | undefined = pass[passFrontendGroup]
  const frontendContainer: boolean | string | undefined = pass[passFrontendContainer]
  const frontendContainerType: string | undefined = pass[passFrontendContainerType]

  if (process.env.THESTRALUI_TARGET === 'web' && containerValue) {
    containerName ??= typeof containerValue === 'string' ? containerValue : undefined
    containerType ??= 'inline-size'
    contributeValue(
      styleState,
      containerName ? 'container' : 'containerType',
      containerName ? `${containerName} / ${containerType}` : containerType
    )
  }

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`split-styles-propsend`
  }

  const conditionalStates = styleState.flatStateKeys
  const usesSafeArea = styleState.flatUsesSafeArea
  const hasMedia = styleState.flatMediaKeys?.size ? styleState.flatMediaKeys : false

  // a platform driver with native pseudo states rides the emitter path: the
  // whole frame completes inline instead of as classes. The frame is neutral,
  // so choosing the policy after the pass costs nothing to undo.
  if (styleProps.canPlatformPseudo && styleState.flatHasPlatformPseudo) {
    shouldDoClasses = false
    styleState.flatShouldDoClasses = false
    if (styleState.transformAccumulator) {
      mergeStyle(
        styleState,
        'transform',
        finalizeTransformAccumulator(styleState.transformAccumulator),
        true
      )
      styleState.transformAccumulator = undefined
    }
  }

  if (styleProps.stylePieceEntries) {
    const slots = (styleState as DirectState).flatSlots
    if (slots) {
      for (const [slot, entries] of slots) styleProps.stylePieceEntries[slot] = entries
    }
  }
  completeResolvedStyles(styleState)
  const pseudoGroups = styleState.flatGroupKeys?.size
    ? styleState.flatGroupKeys
    : undefined
  const mediaGroups = styleState.flatGroupMedia?.size
    ? styleState.flatGroupMedia
    : undefined
  if (styleProps.isStatic) {
    // A live font scale cannot be folded into a build-time style.
    if (styleState.readRuntimeTextScale) return null
    for (const property in classNames) {
      const identifier = classNames[property]
      if (rulesToInsert[identifier]) continue
      const rules = getRulesForIdentifier(identifier)
      if (rules) {
        rulesToInsert[identifier] = [
          property,
          '',
          identifier,
          undefined,
          rules,
        ] as StyleObject
      }
    }
  }

  // hand the selected transition to animation drivers and keep it out of native
  // destination styles, where `transition` is not a React Native style key.
  const effectiveTransition = styleState.style?.transition as
    | TransitionProp
    | null
    | undefined
  if (
    effectiveTransition != null &&
    styleState.style &&
    (process.env.THESTRALUI_TARGET === 'native' || driverOutputStyle !== 'css')
  ) {
    delete styleState.style.transition
  }

  // on native, container config is context + layout measurement, never a
  // react-native style key
  if (process.env.THESTRALUI_TARGET === 'native' && styleState.style) {
    if ('containerType' in styleState.style) delete styleState.style.containerType
    if ('containerName' in styleState.style) delete styleState.style.containerName
  }

  // style prop after:

  const avoidNormalize = noNormalize === false

  if (!avoidNormalize) {
    if (process.env.THESTRALUI_TARGET === 'native' && styleState.style) {
      fixStyles(styleState.style)
    }

    if (styleState.transformAccumulator && !styleState.flatShouldDoClasses) {
      styleState.style ||= {}
      styleState.style.transform = finalizeTransformAccumulator(
        styleState.transformAccumulator
      )
    }

    // add in defaults if not set:
    if (parentSplitStyles) {
      if (process.env.THESTRALUI_TARGET === 'web') {
        if (shouldDoClasses) {
          for (const key in parentSplitStyles.classNames) {
            const val = parentSplitStyles.classNames[key]
            if ((styleState.style && key in styleState.style) || key in classNames)
              continue
            classNames[key] = val
          }
        }
      }
      if (!shouldDoClasses) {
        for (const key in parentSplitStyles.style) {
          if (key in classNames || (styleState.style && key in styleState.style)) continue
          styleState.style ||= {}
          ;(styleState.style as Record<string, unknown>)[key] =
            parentSplitStyles.style[key as keyof typeof parentSplitStyles.style]
        }
      }
    }
  }

  // Button for example uses disableClassName: true but renders to a 'button' element, so needs this
  if (process.env.THESTRALUI_TARGET === 'web') {
    const shouldStringifyTransforms =
      !noNormalize && !isHOC && (!isAnimated || driverInputStyle === 'css')

    if (shouldStringifyTransforms && Array.isArray(styleState.style?.transform)) {
      styleState.style.transform = transformsToString(styleState.style!.transform) as any
    }
  }

  if (process.env.THESTRALUI_TARGET === 'web') {
    flushDirectStyles(styleState)
  }

  let nativeTextMetrics: NativeTextMetrics | undefined
  let nativeSystemFont = false
  // native: swap out the right family based on weight/style
  if (process.env.THESTRALUI_TARGET === 'native') {
    if (
      isText &&
      (processedProps['aria-valuemin'] != null ||
        processedProps['aria-valuemax'] != null ||
        processedProps['aria-valuenow'] != null ||
        processedProps['aria-valuetext'] != null)
    ) {
      const value = { ...viewProps.accessibilityValue }
      for (const key of ['min', 'max', 'now', 'text'] as const) {
        const attribute = 'aria-value' + key
        if (processedProps[attribute] != null) value[key] = processedProps[attribute]
        delete viewProps[attribute]
      }
      viewProps.accessibilityValue = value
    }
    // Resolve visibility once, after precedence. Lowering hidden earlier
    // loses the original opacity and pointer policy on a visible override.
    const visibility = styleState.style?.visibility
    if (visibility !== undefined && styleState.style) {
      delete styleState.style.visibility
      if (visibility === 'hidden') {
        styleState.style.opacity = 0
        styleState.style.pointerEvents = 'none'
        viewProps.accessible = false
        viewProps.accessibilityElementsHidden = true
        viewProps.importantForAccessibility = 'no-hide-descendants'
        viewProps.tabIndex = -1
      }
    }
    // Focus navigation and accessibility grouping are separate. A labeled
    // graphic is a leaf, while a keyboard container can hold other actions.
    const role = viewProps.role ?? viewProps.accessibilityRole
    if (
      (viewProps.tabIndex === 0 && !containsAction(viewProps.children)) ||
      ((role === 'img' || role === 'image') &&
        (viewProps['aria-label'] || viewProps.accessibilityLabel))
    ) {
      viewProps.accessible ??= true
    }

    if (
      (isText || isInput || staticConfig.isDOM) &&
      !isHOC &&
      (styleState.nativeLineHeight !== undefined ||
        styleState.style?.fontSize !== undefined ||
        componentContext?.parentFontSize !== undefined ||
        componentContext?.parentLineHeight !== undefined)
    ) {
      const style = (styleState.style ||= {})
      let lineHeight =
        styleState.nativeLineHeight ?? parentSplitStyles?.nativeTextMetrics?.lineHeight
      if (typeof lineHeight === 'string') {
        const length = resolveNativeUnits('lineHeight', lineHeight, styleState)
        if (typeof length === 'number') lineHeight = `${length}px`
      }
      nativeTextMetrics = resolveTextMetrics(
        style,
        lineHeight,
        componentContext,
        styleProps.isStatic,
        !staticConfig.isDOM &&
          !(processedProps.asChild && isThestralUIElement(processedProps.children)) &&
          !isThestralUIElement(processedProps.render)
      )
      if (staticConfig.isDOM) viewProps.__textMetrics = nativeTextMetrics
      // resolveTextMetrics writes fontSize/lineHeight after the inline merge
      // compare above, so an inherited-only change (new parent leading with
      // unchanged own props) must opt out of the prev-style swap below
      const directText = styleState as DirectState
      const prevTextStyle = directText.flatPrevStyle
      if (prevTextStyle && !directText.flatStyleChanged) {
        const resolvedTextStyle = styleState.style
        if (
          resolvedTextStyle &&
          (resolvedTextStyle.fontSize !== prevTextStyle.fontSize ||
            resolvedTextStyle.lineHeight !== prevTextStyle.lineHeight)
        ) {
          directText.flatStyleChanged = true
        }
      }
    }
    const style = styleState.style
    if (style?.fontFamily === 'inherit') delete style.fontFamily
    if (style?.fontFamily) {
      const fonts = styleState.context?.language
        ? getDynamicEnv(styleState).fonts
        : conf.fontsParsed
      const font = styleState.fontFamily ? fonts[styleState.fontFamily] : undefined
      const faceInfo = (font ?? getFont(style.fontFamily as string))?.face
      const weight = style.fontWeight as FontWeightValues
      const faceStyle = (style.fontStyle || 'normal') as 'normal' | 'italic'
      const faceWeight =
        weight === 'bold' ? '700' : !weight || weight === 'normal' ? '400' : weight
      const overrideFace = getVariableValue(faceInfo?.[faceWeight]?.[faceStyle])
      if (
        styleProps.isStatic &&
        font &&
        (style.fontFamily === 'System' || style.fontFamily === 'sans-serif')
      ) {
        // A fallback face follows the configured family. A registered face keeps its literal name.
        const authored = conf.fonts[styleState.fontFamily!]
        nativeSystemFont =
          !overrideFace ||
          getVariableValue(authored.face?.[weight]?.[faceStyle]) ===
            getVariableValue(authored.family)
      }
      if (
        needsDefaultAndroidTypeface(style.fontFamily, weight) &&
        (!overrideFace || overrideFace === style.fontFamily) &&
        (isAndroid || (styleProps.isStatic && nativeSystemFont))
      ) {
        // A root can omit the family to retain the exact numeric weight. A
        // nested span must override the family it would inherit from its parent.
        if (!styleProps.isStatic) {
          if (styleProps.hasTextAncestor)
            style.fontFamily = nativeFontFamily(style.fontFamily as string)
          else delete style.fontFamily
        }
      } else if (overrideFace) {
        style.fontFamily = overrideFace
        styleState.fontFamily = overrideFace
        // If we pass both font family (e.g. InterBold) and a font weight (e.g. 900), android gets confused and just shows the default font, so we remove these:
        delete style.fontWeight
        delete style.fontStyle
      }
      if (
        !isProd &&
        process.env.NODE_ENV === 'development' &&
        debug &&
        debug !== 'profile'
      ) {
        log(`Found fontFamily native: ${style.fontFamily}`, faceInfo)
      }
    }
    if (styleState.style) {
      styleState.style = normalizeNativeStyle(styleState.style)
    }
  }

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`split-styles-pre-result`
  }

  // stamp exact token provenance onto the final winning style object. on native
  // (and non-className web) this is the same identity assigned to viewProps.style,
  // so a consumer inspecting the host node's style can recover the token + theme
  // behind each resolved value without any enumerable-key or RN-output change.
  if (
    process.env.NODE_ENV === 'development' &&
    shouldTrackStyleTokenProvenance &&
    styleState.style &&
    styleState.tokenProvenance
  ) {
    const provenance: StyleTokenProvenance = {}
    let hasProvenance = false
    for (const key in styleState.tokenProvenance) {
      provenance[key] = { token: styleState.tokenProvenance[key], theme: themeName }
      hasProvenance = true
    }
    if (hasProvenance) {
      setStyleTokenProvenance(styleState.style, provenance)
    }
  }

  // native style stability: mergeStyle compares scalar values inline, but
  // transforms finalize later and need their own value comparison.
  if (process.env.THESTRALUI_TARGET === 'native') {
    const direct = styleState as DirectState
    const prevStyle = direct.flatPrevStyle
    if (
      prevStyle &&
      styleState.style &&
      !direct.flatStyleChanged &&
      Object.keys(prevStyle).length === Object.keys(styleState.style).length
    ) {
      const previousTransform = prevStyle.transform
      const nextTransform = styleState.style.transform
      let transformMatches = previousTransform === nextTransform
      if (
        !transformMatches &&
        Array.isArray(previousTransform) &&
        Array.isArray(nextTransform) &&
        previousTransform.length === nextTransform.length
      ) {
        transformMatches = true
        for (let index = 0; index < nextTransform.length; index++) {
          const previousPart = previousTransform[index]
          const nextPart = nextTransform[index]
          if (previousPart === nextPart) continue
          if (
            !previousPart ||
            !nextPart ||
            typeof previousPart !== 'object' ||
            typeof nextPart !== 'object'
          ) {
            transformMatches = false
            break
          }
          const keys = Object.keys(nextPart)
          if (keys.length !== Object.keys(previousPart).length) {
            transformMatches = false
            break
          }
          for (const key of keys) {
            const previousValue = previousPart[key]
            const nextValue = nextPart[key]
            if (
              previousValue !== nextValue &&
              !(
                Array.isArray(previousValue) &&
                Array.isArray(nextValue) &&
                previousValue.length === nextValue.length &&
                nextValue.every(
                  (value, valueIndex) => value === previousValue[valueIndex]
                )
              )
            ) {
              transformMatches = false
              break
            }
          }
          if (!transformMatches) break
        }
      }
      if (transformMatches) styleState.style = prevStyle as any
    }
  }

  // built without conditional spreads: this runs once per component render and
  // each spread transpiles to an ownKeys/defineProperty helper chain that
  // profiles at several percent of total style-resolution time
  const result: GetStyleResult = {
    hasMedia,
    fontFamily: styleState.fontFamily,
    viewProps,
    style: styleState.style as any,
    classNames,
    rulesToInsert,
    pseudoGroups,
    mediaGroups,
    overriddenContextProps: styleState.overriddenContextProps,
  }
  if (process.env.THESTRALUI_TARGET === 'native' && nativeTextMetrics)
    result.nativeTextMetrics = nativeTextMetrics
  if (process.env.THESTRALUI_TARGET === 'native' && nativeSystemFont)
    Object.assign(result, { nativeSystemFont: true })
  if (effectiveTransition != null) result.effectiveTransition = effectiveTransition
  if (conditionalStates) result.programStates = conditionalStates
  if (usesSafeArea) result.usesSafeArea = true
  if ((styleState as DirectState).flatUsesWindow) windowDependentStyles.add(result)
  if ((styleState as DirectState).flatDynamicThemeAccess) result.dynamicThemeAccess = true

  if (styleState.flatEnterKeys || styleState.flatExitKeys) {
    result.programLifecycleStyleKeys = {
      enter: effectiveLifecycleKeys(styleState.flatEnterKeys),
      exit: effectiveLifecycleKeys(styleState.flatExitKeys),
    }
  }
  if (styleState.flatHasEnterStyle) result.hasEnterStyle = true
  if (styleState.flatHasPlatformPseudo) result.platformPseudo = true
  if (frontendGroup !== undefined) result.frontendGroup = frontendGroup
  if (frontendContainer !== undefined) result.frontendContainer = frontendContainer
  if (frontendContainerType !== undefined) {
    result.frontendContainerType = frontendContainerType
  }

  if (!noMergeStyle) {
    if (!asChildExceptStyleLike) {
      const style = styleState.style

      if (process.env.THESTRALUI_TARGET === 'web') {
        // Inline styles cannot express descendant hit testing. Keep the box
        // policy for the base stylesheet and emit a browser value on the host.
        const pointer = style?.pointerEvents
        if (!isHOC && style && (pointer === 'box-only' || pointer === 'box-none')) {
          viewProps['data-t-pointer-events'] = pointer
          style.pointerEvents = pointer === 'box-only' ? 'auto' : 'none'
        }
        // merge className and style back into viewProps:
        // only emit font class if fontFamily was explicitly in props (not from defaults)
        const fontFamily = isText || isInput ? styleState.fontFamily : null
        const fontFamilyClassName = fontFamily ? `font_${fontFamily}` : ''
        const group = props.group ?? frontendGroup
        const groupClassName = group ? `t_group_${group}` : ''
        // core host classes carry the base web reset. component hooks are
        // ordinary authored className defaults and do not derive from React identity.
        // DOM hosts carry is_DOM (never is_Text/is_View): its :where() reset
        // sets no display, so the browser stylesheet decides block vs inline.
        let finalClassName = staticConfig.isDOM
          ? 'is_DOM'
          : isText
            ? 'is_Text'
            : 'is_View'
        if (fontFamilyClassName) finalClassName += ` ${fontFamilyClassName}`
        // Pass structured declarations through a styled slot boundary.
        // Raw class strings cannot resolve child precedence independently
        // of which rule was first inserted in the document.
        const passClassNames = isHOC || (asChild && isThestralUIElement(props.children))
        let hasPropertyClassNames = false
        if (classNames) {
          for (const key in classNames) {
            hasPropertyClassNames = true
            if (!passClassNames) finalClassName += ` ${classNames[key]}`
          }
        }
        if (groupClassName) finalClassName += ` ${groupClassName}`
        if (className) finalClassName += ` ${className}`
        if (passClassNames && hasPropertyClassNames) {
          viewProps[HOC_CLASSNAME_MARKER] = [
            classNames,
            (styleState as DirectState).flatCapturedSlots,
            !!asChild,
          ] satisfies HOCClassNames
        }
        if (finalClassName) {
          viewProps.className = finalClassName
        }
        if (style) {
          viewProps.style = style as any
        }
      } else {
        if (style) {
          // A styled wrapper forwards a resolved RN family, which may contain CSS punctuation.
          if (isHOC && style.fontFamily) {
            styleOriginalValues.set(style, {
              fontFamily: styleState.fontFamily ?? style.fontFamily,
            })
          }
          viewProps.style = style as any
        }
      }
    }
  }

  if (!isProd && process.env.NODE_ENV === 'development' && debug === 'verbose') {
    if (isClient && isDevTools) {
      // end collapsed log above
      console.groupEnd()

      console.groupCollapsed('🔹 getSplitStyles ===>')
      try {
        // prettier-ignore
        const logs = {
          ...((props as any).__thestraluiStyleDebugReceipt && {
            receipt: (props as any).__thestraluiStyleDebugReceipt as StyleDebugReceipt,
          }),
          ...result,
          className,
          componentState,
          viewProps,
          rulesToInsert,
          parentSplitStyles,
        }
        for (const key in logs) {
          log(key, logs[key])
        }
      } catch {
        // RN can run into PayloadTooLargeError: request entity too large
      }
      console.groupEnd()
    }
  }

  if (!isProd && process.env.NODE_ENV === 'development' && (globalThis as any).time) {
    void time`split-styles-done`
  }

  return result
}

const stylePieceStaticConfig = {
  acceptsClassName: true,
  isText: true,
  validStyles: stylePropsInput,
} as StaticConfig

type CompiledStylePiece = {
  slots: Record<string, AtomicSlotEntry[]>
  directClassNames: ClassNamesObject
  programStates?: Set<string>
  mediaKeys?: Set<string>
  pseudoGroups?: Set<string>
  mediaGroups?: Set<string>
  dynamicThemeAccess?: boolean
}

const compiledStylePieces = new WeakMap<StylePiece, CompiledStylePiece>()

const compileStylePieceRuntime = (piece: StylePiece, layer: 'base' | 'style') => {
  if (!canGenerateCSS) return
  const conf = getConfigMaybe()
  if (!conf) return
  const themeName = Object.keys(conf.themes)[0] || ''
  const theme = conf.themes[themeName] || {}
  const definition = piece[stylePieceSymbol].styleObject
  const isBase = layer === 'base'
  const slots: Record<string, AtomicSlotEntry[]> = {}
  const split = getSplitStyles(
    isBase ? {} : { style: definition },
    isBase
      ? ({
          ...stylePieceStaticConfig,
          baseStyle: definition,
          disableBaseStylePiece: true,
        } as StaticConfig)
      : stylePieceStaticConfig,
    theme,
    themeName,
    defaultComponentStateMounted,
    {
      isAnimated: false,
      resolveValues: 'variable',
      stylePieceEntries: slots,
    }
  )
  if (!split) return
  const directClassNames: ClassNamesObject = {}
  for (const key in split.classNames) {
    if (!(key in slots)) directClassNames[key] = split.classNames[key]
  }
  compiledStylePieces.set(piece, {
    slots,
    directClassNames,
    programStates: split.programStates,
    mediaKeys: split.hasMedia instanceof Set ? split.hasMedia : undefined,
    pseudoGroups: split.pseudoGroups,
    mediaGroups: split.mediaGroups,
    dynamicThemeAccess: split.dynamicThemeAccess,
  })
  const byKey = piece[stylePieceSymbol].byKey
  let className = ''
  for (const key in split.classNames) {
    const identifier = split.classNames[key]
    byKey[key] = identifier
    className = className ? `${className} ${identifier}` : identifier
  }
  piece.className = className
  if (isClient) insertStyleRules(split.rulesToInsert)
}

setStylePieceCompiler(compileStylePieceRuntime, resolveStylePieceForTheme)

export function resolveStylePieceForTheme(
  piece: StylePiece,
  theme: ThemeParsed,
  themeName: string
) {
  const split = getSplitStyles(
    { style: piece },
    stylePieceStaticConfig,
    theme,
    themeName,
    defaultComponentStateMounted,
    {
      isAnimated: false,
      resolveValues: 'value',
    }
  )
  // The splitter types every host as a View. Text pieces also retain their
  // resolved font properties in this same inline object.
  return (split?.style ?? {}) as TextStyle & NativeTextStyle
}

const resolvedStylePieceCache = new WeakMap<StylePiece, WeakMap<object, TextStyle>>()

function resolveStylePiece(styleState: GetStyleState, piece: StylePiece): TextStyle {
  const definition = piece[stylePieceSymbol].styleObject
  if (!isStylePieceCacheable(piece)) {
    return resolveStyleObject(styleState, definition)
  }
  let themeCache = resolvedStylePieceCache.get(piece)
  if (!themeCache) {
    themeCache = new WeakMap()
    resolvedStylePieceCache.set(piece, themeCache)
  }
  const theme = styleState.theme as object
  const cached = themeCache.get(theme)
  if (cached) return cached
  const resolved = resolveStyleObject(styleState, definition)
  if (!styleState.flatUsesSafeArea) themeCache.set(theme, resolved)
  return resolved
}

function applyStylePieceClasses(
  styleState: GetStyleState,
  piece: StylePiece,
  sourceLayer: number
) {
  let compiled = compiledStylePieces.get(piece)
  if (!compiled && process.env.THESTRALUI_TARGET === 'web' && getConfigMaybe()) {
    compileStylePieceRuntime(piece, 'style')
    compiled = compiledStylePieces.get(piece)
  }
  if (compiled) {
    const direct = styleState as DirectState
    const slots = (direct.flatSlots ||= new Map())
    for (const slot in compiled.slots) {
      for (const entry of compiled.slots[slot]) {
        const property = entry[0]
        const conditional = !!entry[2]
        if (!ownsSourceLayer(styleState, property, conditional)) continue
        writeStyleSlot(slots, slot, [...entry], sourceLayer)
      }
    }
    if (compiled.programStates) {
      const target = (styleState.flatStateKeys ||= new Set())
      for (const key of compiled.programStates) target.add(key)
    }
    if (compiled.mediaKeys) {
      const target = (styleState.flatMediaKeys ||= new Set())
      for (const key of compiled.mediaKeys) target.add(key)
    }
    if (compiled.pseudoGroups) {
      const target = (styleState.flatGroupKeys ||= new Set())
      for (const key of compiled.pseudoGroups) target.add(key)
    }
    if (compiled.mediaGroups) {
      const target = (styleState.flatGroupMedia ||= new Set())
      for (const key of compiled.mediaGroups) target.add(key)
    }
    if (compiled.dynamicThemeAccess) direct.flatDynamicThemeAccess = true
    for (const property in compiled.directClassNames) {
      styleState.classNames[property] = compiled.directClassNames[property]
    }
    return true
  }

  const byKey = piece[stylePieceSymbol].byKey
  const direct = styleState as DirectState
  const layers = (direct.flatPropertyLayers ||= new Map())
  let applied = false
  for (const property in byKey) {
    const previousLayer = layers.get(property)
    if (previousLayer !== undefined && previousLayer > sourceLayer) continue
    clearDirectStyle(styleState, property)
    styleState.classNames[property] = byKey[property]
    layers.set(property, sourceLayer)
    const identifier = byKey[property]
    const fallbackRules = getRulesForIdentifier(identifier)
    const shouldInsert =
      styleState.styleProps.isStatic || shouldInsertStyleRules(identifier)
    if (fallbackRules && shouldInsert) {
      styleState.flatRulesToInsert![identifier] = [
        property,
        '',
        identifier,
        undefined,
        fallbackRules,
      ] as StyleObject
    }
    applied = true
  }
  return applied
}

function writeStyleSlot(
  slots: Map<string, AtomicSlotEntry[]>,
  slot: string,
  source: AtomicSlotEntry,
  sourceLayer: number
) {
  let list = slots.get(slot)
  if (!list) slots.set(slot, (list = []))
  const flags = source[7]! & 31
  const identity = source[3]
  const condition = source[2]
  for (let index = 0; index < list.length; index++) {
    const entry = list[index]
    const entryFlags = entry[7]! & 31
    if (
      (entryFlags & (recordInline | recordCSS)) !==
      (flags & (recordInline | recordCSS))
    ) {
      // a piece landing after a plain style value replaces its inline record
      if (
        sourceLayer === sourceLayerStyle &&
        entry[7]! >> 5 === sourceLayerStyle &&
        entry[0] === source[0] &&
        !condition &&
        !entry[2]
      ) {
        list.splice(index--, 1)
      }
      continue
    }
    if (entry[0] !== source[0]) continue
    if (flags & recordDefault) {
      if (!(entryFlags & recordDefault) && (!entry[2] || entry[3] === identity)) return
    } else if (entryFlags & recordDefault && (!condition || entry[3] === identity)) {
      list.splice(index--, 1)
      continue
    }
    if (entry[3] === identity) {
      list.splice(index, 1)
      break
    }
  }
  source[7] = flags | (sourceLayer << 5)
  list.push(source)
}

function mergeStyle(
  styleState: GetStyleState,
  key: string,
  val: any,
  disableNormalize = false,
  originalVal?: any
) {
  const { viewProps, styleProps, staticConfig } = styleState

  // track context overrides for pseudo/media styles (issues #3670, #3676):
  // when a style sets a key the styled context declares, propagate it via
  // overriddenContextProps using the original token value (like '8') rather
  // than the resolved CSS variable, so children's functional variants can look
  // up token values. membership is a per-staticConfig cached Set.
  const contextPropSet = (styleState as DirectState).flatStyleStaticConfig!
    .styledContextKeys
  if (contextPropSet?.has(key)) {
    styleState.overriddenContextProps ||= {}
    // priority: originalVal from propMapper, tracked original from variant
    // resolution, then the value itself
    const originalFromState = styleState.originalContextPropValues?.[key]
    styleState.overriddenContextProps[key] = originalVal ?? originalFromState ?? val
  }

  if (key === 'transform' || key in stylePropsTransform) {
    styleState.transformAccumulator ||= createTransformAccumulator()
    addTransformValue(styleState.transformAccumulator, key, val)
  } else {
    const shouldNormalize =
      process.env.THESTRALUI_TARGET === 'web' &&
      !disableNormalize &&
      !styleProps.noNormalize
    let out = shouldNormalize ? normalizeValueWithProperty(val, key) : val
    if (process.env.THESTRALUI_TARGET === 'native' && key === 'fontFamily') {
      // Two tokens can share a native family but select different weight/style faces.
      styleState.fontFamily = getFontFamilyFromNameOrVariable(
        typeof originalVal === 'string' && originalVal.startsWith('$')
          ? originalVal.slice(1)
          : originalVal,
        styleState.conf
      )
    }
    if (process.env.THESTRALUI_TARGET === 'native' && typeof out === 'string') {
      if (/\d(?:[dls]?v[wh]|vmin|vmax|rem)\b/i.test(out)) {
        ;(styleState as DirectState).flatUsesWindow = true
      }
      // Leading is resolved after the font size, but its container dependency
      // must be registered here alongside the other native lengths.
      if (/cq[iwhb]/i.test(out) || (out.includes('%') && /(?:calc|clamp)\(/i.test(out))) {
        ;(styleState.flatGroupKeys ||= new Set()).add('@')
        ;(styleState.flatGroupMedia ||= new Set()).add('@')
      }
    }
    if (process.env.THESTRALUI_TARGET === 'native' && key === 'lineHeight') {
      // resolved variant records retain the font Variable as their original value.
      styleState.nativeLineHeight =
        typeof out === 'number' &&
        isVariable(originalVal) &&
        typeof originalVal.val === 'number'
          ? `${out}px`
          : out
    } else if (process.env.THESTRALUI_TARGET === 'native' && typeof out === 'string') {
      out = resolveNativeUnits(key, out, styleState)
    }
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      staticConfig.isInput &&
      key in nativeTextInputColorProps
    ) {
      viewProps[nativeTextInputColorProps[key]] = out
    } else {
      // native style stability: compare each value inline against the previous
      // render's style object. if every key matches we can return the prev ref
      // and skip RN's diffNestedProperty + cloneNodeWithNewProps entirely.
      if (process.env.THESTRALUI_TARGET === 'native') {
        const direct = styleState as DirectState
        if (direct.flatPrevStyle) {
          direct.flatStyleKeyCount = (direct.flatStyleKeyCount || 0) + 1
          if (!direct.flatStyleChanged && direct.flatPrevStyle[key] !== out) {
            direct.flatStyleChanged = true
          }
        }
      }
      styleState.style ||= {}
      ;(styleState.style as Record<string, unknown>)[key] = out
      if (process.env.NODE_ENV === 'development' && shouldTrackStyleTokenProvenance) {
        // dev-tools token provenance: this write is the current winner for `key`,
        // so record the token that produced it, or clear a prior token when a
        // literal wins, keeping literal-over-token exact.
        recordStyleTokenProvenance(styleState, key, originalVal)
      }
    }
  }
}

// track which token produced the winning value for a style key so the final
// style object can expose exact provenance. only the base (painted) style is
// tracked, and a literal override clears any earlier token for that key.
function recordStyleTokenProvenance(
  styleState: GetStyleState,
  key: string,
  originalVal: any
) {
  let tokenName = typeof originalVal === 'string' ? originalVal : ''
  if (tokenName) {
    const slash = tokenName.lastIndexOf('/')
    const opacity = slash === -1 ? NaN : +tokenName.slice(slash + 1)
    if (opacity % 1 === 0 && opacity >= 0 && opacity <= 100) {
      tokenName = tokenName.slice(0, slash)
    }
  }
  const isConfiguredToken =
    tokenName !== '' &&
    (tokenName in styleState.theme ||
      tokenName in (styleState.conf.themes?.[styleState.flatThemeName || ''] || {}) ||
      Object.values(styleState.conf.tokensParsed).some(
        (category) => tokenName in category
      ))
  if (isConfiguredToken) {
    ;(styleState.tokenProvenance ||= {})[key] = originalVal
  } else if (styleState.tokenProvenance && key in styleState.tokenProvenance) {
    delete styleState.tokenProvenance[key]
  }
}

const resolveStyleObject = (
  styleState: GetStyleState,
  styleIn: Record<string, any>
): TextStyle => {
  const { conf, styleProps } = styleState
  const styleOut: TextStyle & Record<string, unknown> = {}
  let originalValues: Record<string, any> | undefined
  const styleInOriginalValues = styleOriginalValues.get(styleIn)
  const childState: GetStyleState = {
    ...styleState,
    classNames: {},
    flatShouldDoClasses: false,
    props: styleIn,
    style: styleOut,
    transformAccumulator: undefined,
  }
  ;(childState as DirectState).flatAtomics = undefined
  ;(childState as DirectState).flatSlots = undefined
  ;(childState as DirectState).flatPropertyLayers = undefined
  const mergeAccepted: MergeStyle = (
    _state,
    key,
    value,
    disableNormalize,
    originalValue
  ) => {
    styleOut[key] =
      disableNormalize || styleProps.noNormalize
        ? value
        : normalizeValueWithProperty(value, key)
    const trackedOriginal = styleInOriginalValues?.[key] ?? originalValue
    if (trackedOriginal !== undefined) {
      ;(originalValues ||= {})[key] = trackedOriginal
    }
  }
  for (let key in styleIn) {
    const value = styleIn[key]
    key = (conf.shorthands as Record<string, string | undefined>)[key] || key
    if (key in skipProps || value == null) continue
    contributeValue(childState, key, value)
  }
  completeResolvedStyles(childState, mergeAccepted)
  // Conditions in an inline fragment still belong to the rendering frame.
  styleState.flatMediaKeys ??= childState.flatMediaKeys
  styleState.flatStateKeys ??= childState.flatStateKeys
  styleState.flatGroupKeys ??= childState.flatGroupKeys
  styleState.flatGroupMedia ??= childState.flatGroupMedia
  if (childState.flatUsesSafeArea) styleState.flatUsesSafeArea = true
  if (childState.transformAccumulator) {
    styleOut.transform = finalizeTransformAccumulator(childState.transformAccumulator)
  }
  if (process.env.THESTRALUI_TARGET === 'native' && !styleProps.noNormalize) {
    fixStyles(styleOut)
  }
  if (originalValues) {
    styleOriginalValues.set(styleOut, originalValues)
  }
  return styleOut
}

export type MergeStyle = (
  state: GetStyleState,
  key: string,
  value: any,
  disableNormalize?: boolean,
  originalValue?: any
) => void

type HOCClassNames = [
  classNames: ClassNamesObject,
  slots: Map<string, AtomicSlotEntry[]> | undefined,
  fromSlot: boolean,
]

export const windowDependentStyles = new WeakSet<GetStyleResult>()

type DirectState = GetStyleState & {
  flatConsumerClass?: boolean
  flatUsesWindow?: boolean
  // set while a plain style prop value contributes, so its record stays inline
  flatInlineStyleProp?: boolean
  flatConditions?: Map<string, Condition>
  flatConditionsClassed?: boolean
  flatPass?: StylePass
  flatStyleStaticConfig?: StyleStaticConfig
  flatSlots?: Map<string, AtomicSlotEntry[]>
  // a styled HOC hands its class slot entries to the frame it renders
  flatCapturedSlots?: Map<string, AtomicSlotEntry[]>
  flatPropertyLayers?: Map<string, number>
  flatCallerVariantKeys?: Set<string>
  flatAtomics?: Map<string, any>
  flatBoxShadow?: any
  flatBoxShadowSequence?: number
  flatDynamicColors?: Record<string, Record<string, any>>
  flatDynamicThemeAccess?: boolean
  flatTextShadow?: Record<string, any>
  flatConditionalTextShadows?: Map<Condition, Record<string, any>>
  flatWebShadow?: any[]
  // native style stability: inline-compared during the style loop
  flatPrevStyle?: Record<string, any> | null
  flatStyleChanged?: boolean
  flatStyleKeyCount?: number
}

// orders the authored boxShadow value against the shadow-part record so the
// later contribution wins; also feeds the transition dedupe
let frameSequence = 0

const recordInline = 1
const recordNormalize = 2
const recordRetract = 4
const recordDefault = 8
const recordCSS = 16

function writeStyleRecord(
  state: GetStyleState,
  property: string,
  value: any,
  cursor: Condition | null,
  original: any,
  flags: number,
  conditionOverride = -1
) {
  const condition =
    conditionOverride !== -1 ? conditionOverride : cursor ? cursor[conditionValue] : 0
  const identity = cursor ? cursor[conditionKey] : ''
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    value === 'unset' &&
    identity !== ''
  ) {
    // a conditional unset means the platform default while the clause is
    // active. native has no `unset` keyword, so retract the key instead of
    // writing a string react native rejects. the record keeps its identity,
    // so it still overrides the earlier clause and loses to a later one
    value = undefined
    original = undefined
    flags |= recordRetract
  }
  const direct = state as DirectState
  const slots = (direct.flatSlots ||= new Map())
  const sourceLayer = direct.flatPass?.[passSourceLayer] || 0
  if (direct.flatInlineStyleProp) flags |= recordInline
  // css records share a slot per shorthand group so one class covers the
  // group; an inline record keeps its own property slot because the emitter
  // merges exactly one inline winner per slot
  const cssSlot =
    process.env.THESTRALUI_TARGET === 'web' &&
    canGenerateCSS &&
    (state.flatShouldDoClasses || flags & recordCSS)
      ? styleSlot(property)
      : property.startsWith('transition')
        ? 'transition'
        : property
  const slot = flags & recordInline && cssSlot !== property ? property : cssSlot
  let list = slots.get(slot)
  if (!list) slots.set(slot, (list = []))
  // a style array is last-wins per property even across a piece (a class) and
  // a plain value (inline), which otherwise never meet
  if (sourceLayer === sourceLayerStyle && !condition) {
    const other =
      slot === cssSlot ? list : slots.get(flags & recordInline ? cssSlot : property)
    if (other) {
      for (let index = 0; index < other.length; index++) {
        const entry = other[index]
        const entryFlags = entry[7]!
        if (
          entry[0] === property &&
          !entry[2] &&
          entryFlags >> 5 === sourceLayerStyle &&
          (entryFlags & (recordInline | recordCSS)) !==
            (flags & (recordInline | recordCSS))
        ) {
          other.splice(index--, 1)
        }
      }
    }
  }
  writeStyleSlot(
    slots,
    slot,
    [
      property,
      value,
      condition,
      identity,
      cursor ? cursor[conditionSelector] : '',
      cursor ? cursor[conditionWrappers] : undefined,
      original,
      flags,
      undefined,
      !sourceLayer && direct.flatPass?.[passVariantOutput],
    ],
    sourceLayer
  )
}

function streamWriteInline(
  state: GetStyleState,
  property: string,
  value: any,
  cursor: Condition | null,
  original: any,
  normalize = property === 'lineHeight',
  conditionOverride = -1,
  force = false
) {
  writeStyleRecord(
    state,
    property,
    value,
    cursor,
    original,
    (normalize ? recordNormalize : 0) | (force ? recordInline : 0),
    conditionOverride
  )
}

function completeResolvedStyles(state: GetStyleState, merge: MergeStyle = mergeStyle) {
  const direct = state as DirectState
  const shadow = direct.flatWebShadow
  if (shadow && (direct.flatBoxShadowSequence || 0) <= shadow[4]) {
    const offset = shadow[1] || { width: 0, height: 0 }
    const color = normalizeColor(shadow[0], shadow[2] ?? 1)
    if (color) {
      const next = webShadow(offset, shadow[3], color)
      emitProperty(
        state,
        'boxShadow',
        direct.flatBoxShadow ? `${direct.flatBoxShadow}, ${next}` : next,
        null,
        shadow[5],
        shadow[6]
      )
    }
    direct.flatWebShadow = undefined
  }

  if (state.flatShouldDoClasses && state.transformAccumulator) {
    const transform = finalizeTransformAccumulator(state.transformAccumulator)
    state.transformAccumulator = undefined
    writeStyleRecord(
      state,
      'transform',
      Array.isArray(transform) ? transformsToString(transform) : transform,
      null,
      transform,
      0
    )
  }

  const slots = direct.flatSlots
  if (!slots) return

  const capture =
    state.staticConfig.isHOC ||
    (process.env.THESTRALUI_TARGET === 'web' &&
      state.props.asChild &&
      isThestralUIElement(state.props.children))
      ? (direct.flatCapturedSlots ||= new Map())
      : undefined
  for (const [property, entries] of slots) {
    let cssEntries: AtomicSlotEntry[] | undefined
    let inlineWinner: AtomicSlotEntry | undefined
    let importance = -1
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index]
      const flags = entry[7]!
      if (flags & recordCSS || (state.flatShouldDoClasses && !(flags & recordInline))) {
        cssEntries ||= []
        const precedence = entry[2] ? Math.floor(entry[2] / 256) : -1
        const layer = flags >> 5
        // A caller's class can paint the skin, even when its rule is in
        // :where() or loaded first. Keep bare controls protected from host
        // resets and leave explicit props, styles and focus rules alone.
        // Wait for the final host so composed slots retain their source tier.
        if (
          process.env.THESTRALUI_TARGET === 'web' &&
          property === 'background' &&
          layer < sourceLayerProps &&
          !capture &&
          direct.flatConsumerClass &&
          !process.env.THESTRALUI_CSS_LAYER &&
          (typeof document === 'undefined' || typeof CSSLayerBlockRule !== 'undefined')
        ) {
          // Layered and ordinary instances must not share an atomic class.
          entry[3] += '\u001c@layer thestralui'
          entry[5] = ['@layer thestralui', ...(entry[5] || [])]
        }
        let index = cssEntries.length
        while (index > 0) {
          const before = cssEntries[index - 1]
          const beforeLayer = before[7]! >> 5
          if (
            beforeLayer < layer ||
            (beforeLayer === layer &&
              (before[2] ? Math.floor(before[2] / 256) : -1) <= precedence)
          ) {
            break
          }
          index--
        }
        if (index === cssEntries.length) cssEntries.push(entry)
        else cssEntries.splice(index, 0, entry)
      } else if (!entry[2] || entry[2] & 1) {
        const next = entry[2] ? Math.floor(entry[2] / 256) : 0
        if (next >= importance) {
          importance = next
          inlineWinner = entry
        }
      }
    }
    if (cssEntries) {
      registerAtomicSlot(direct, property, cssEntries)
      if (capture) {
        // flagged css so the receiving frame keeps them as classes even when
        // it renders its own styles inline
        for (const entry of cssEntries) {
          entry[7] = entry[7]! | recordCSS
          if (!(entry[2] & 12)) continue
          for (const sibling of cssEntries) {
            if (sibling[0] === entry[0]) sibling[8] = true
          }
        }
        capture.set(property, cssEntries)
      }
    }
    if (inlineWinner) {
      if (inlineWinner[7]! & recordRetract) {
        if (state.style) delete state.style[inlineWinner[0] as keyof TextStyle]
      } else {
        merge(
          state,
          inlineWinner[0],
          inlineWinner[1],
          !(inlineWinner[7]! & recordNormalize),
          inlineWinner[6] !== undefined ? inlineWinner[6] : inlineWinner[1]
        )
      }
    }
  }
  direct.flatSlots = undefined
}

function emitAtParentCondition(
  state: GetStyleState,
  property: string,
  value: any,
  originalValue: any,
  contextOnly: boolean
) {
  const cursor = (state as DirectState).flatPass?.[passParentCursor] as Condition
  if (cursor) {
    emitUnderCondition(
      state,
      property,
      value,
      cursor,
      originalValue,
      contextOnly,
      0,
      value
    )
  } else {
    emitValue(state, property, value, null, originalValue, contextOnly)
  }
}

/**
 * The one place a resolved clause decides whether its payload emits: active
 * conditions always, any resolvable condition while the pass can emit CSS
 * classes, and the iOS dynamic-color theme case on the direct style path.
 * warnMode: 0 silent probe, 1 style path (warn with the authored source),
 * 2 variant clause (warn with the raw payload).
 */
function emitUnderCondition(
  state: GetStyleState,
  property: string,
  value: any,
  cursor: Condition,
  originalValue: any,
  contextOnly: boolean,
  warnMode: number,
  warnSource: any
): number {
  const condition = cursor[conditionValue]
  if (!(condition & conditionResolvedFlag)) {
    if (warnMode && !isProd && process.env.NODE_ENV !== 'production') {
      warnRefusedValue(property!, warnSource, `unknown modifier "${cursor.problem}"`)
    }
    return 0
  }
  emitValue(
    state,
    property,
    value,
    cursor,
    // the variant path (warnMode 2) forwards its tracked original verbatim;
    // the direct paths fall back to the payload itself so consumers like the
    // iOS dynamic-color scheme keep the authored spelling
    warnMode === 2 ? originalValue : (originalValue ?? value),
    contextOnly
  )
  if (condition & 2) {
    if (condition & 4) state.flatHasEnterStyle = true
    if (condition & conditionPlatformPseudoFlag) state.flatHasPlatformPseudo = true
  }
  return condition
}

const formatScanFailure = (
  failure: string | undefined | null,
  source: string,
  failureIndex: number
) =>
  failure === 'invalid-character'
    ? `"${source[failureIndex]}" would end the declaration or rule`
    : failure === 'unterminated-string'
      ? 'an unterminated string'
      : failure === 'unterminated-comment'
        ? 'an unterminated "/*" comment'
        : failure === 'stray-comment-close'
          ? 'a stray "*/"'
          : failure === 'over-deep-clause'
            ? `a clause with more than ${grammarMaxNonPlatformDepth} non-platform conditions`
            : 'an unterminated "("'

const warnScanFailure = (
  property: string,
  source: string,
  failure: string | undefined | null,
  failureIndex: number
) => {
  if (!isProd && process.env.NODE_ENV === 'development') {
    warnRefusedValue(property, source, formatScanFailure(failure, source, failureIndex))
  }
}

const borderTargets: Record<string, string[]> = {
  border: ['Top', 'Right', 'Bottom', 'Left'],
  borderTop: ['Top'],
  borderRight: ['Right'],
  borderBottom: ['Bottom'],
  borderLeft: ['Left'],
  outline: [''],
  borderBlock: ['BlockStart', 'BlockEnd'],
  borderInline: ['InlineStart', 'InlineEnd'],
}

const parsedSlices = new WeakMap<object, (string | undefined)[]>()

function ownsSourceLayer(state: GetStyleState, property: string, conditional = false) {
  const direct = state as DirectState
  const layer = direct.flatPass?.[passSourceLayer] || 0
  const layers = (direct.flatPropertyLayers ||= new Map())
  const previous = layers.get(property)
  if (!layer && !conditional && !direct.flatPass?.[passVariantOutput]) {
    // a later authored base replaces the default variant's entire output for
    // this property, including its responsive clauses. direct clauses retain
    // their own slots, so a conditional-only override still keeps the base.
    const entries = direct.flatSlots?.get(
      process.env.THESTRALUI_TARGET === 'web' ? styleSlot(property) : property
    )
    if (entries) {
      for (let index = entries.length; index--; ) {
        if (entries[index][0] === property && entries[index][9]) entries.splice(index, 1)
      }
    }
  }
  if (previous! > layer) return false
  // a conditional contribution retains the lower tier's base and ownership.
  // comparisons with an absent previous layer are false.
  if (conditional && previous !== layer) return true
  if (previous! < layer) clearDirectStyle(state, property)
  layers.set(property, layer)
  return true
}

function emitProperty(
  state: GetStyleState,
  property: string,
  value: any,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  if (!ownsSourceLayer(state, property, cursor !== null)) return
  const direct = state as DirectState
  const condition = cursor ? cursor[conditionValue] : 0
  const theme = cursor ? cursor[conditionTheme] : ''
  // A compound clause still depends on its non-scheme conditions. Aggregate
  // only standalone scheme clauses and let the normal cascade handle others.
  const dynamic =
    process.env.THESTRALUI_TARGET === 'native' &&
    theme &&
    supportsDynamicColorIOS &&
    cursor![conditionKey] === theme &&
    (state.styleProps as SplitStyleProps & { followsSystemScheme?: boolean })
      .followsSystemScheme !== false &&
    getSetting('fastSchemeChange') &&
    isColorStyleKey(property)
  if (process.env.THESTRALUI_TARGET === 'native' && theme && !dynamic)
    direct.flatDynamicThemeAccess = true
  if (
    condition &&
    (!(condition & 2) ||
      (!(condition & 1) && !(canGenerateCSS && state.flatShouldDoClasses) && !dynamic))
  ) {
    return
  }
  if (process.env.THESTRALUI_TARGET === 'web' && value === false && !condition) {
    clearDirectStyle(state, property)
    if (direct.flatStyleStaticConfig?.styledContextKeys?.has(property)) {
      ;(state.overriddenContextProps ||= {})[property] = false
    }
    return
  }
  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    property === 'fontFamily' &&
    (!condition || condition & 1)
  ) {
    // The font class selects metrics as well as the face. Track the active
    // authored token even when the face itself is emitted as a CSS rule.
    const authored =
      typeof originalValue === 'string' ? originalValue.replace(/^\$/, '') : originalValue
    state.fontFamily =
      getFontFamilyFromNameOrVariable(authored, state.conf) ??
      getFontFamilyFromNameOrVariable(value, state.conf)
  }
  if (condition & 4) (state.flatEnterKeys ||= new Set()).add(property)
  if (condition & conditionExitFlag) (state.flatExitKeys ||= new Set()).add(property)

  if (dynamic) {
    const colors = (direct.flatDynamicColors ||= {})
    let schemes = colors[property]
    if (!schemes) {
      schemes = colors[property] = {}
      const base = direct.flatSlots?.get(property)?.find((entry) => !entry[2])?.[1]
      if (base !== undefined) {
        schemes.light = extractValueFromDynamic(base, 'light')
        schemes.dark = extractValueFromDynamic(base, 'dark')
      }
    }
    schemes[theme] = extractValueFromDynamic(value, theme)
    streamWriteInline(
      state,
      property,
      { dynamic: { ...schemes } },
      cursor,
      originalValue,
      true,
      // a DynamicColorIOS aggregate applies on every scheme: force the
      // active bit by addition — the packed condition exceeds Int32, so a
      // bitwise write would corrupt it
      condition & 1 ? condition : condition + 1
    )
    return
  }

  if (contextOnly) {
    if (!condition || condition & 1) {
      ;(state.overriddenContextProps ||= {})[property] = originalValue
    }
    return
  }

  if (
    canGenerateCSS &&
    state.flatShouldDoClasses &&
    !condition &&
    property === 'transform'
  ) {
    if (!isProd && process.env.NODE_ENV === 'development' && state.transformAccumulator) {
      for (const part of getTransformPartKeys(state.transformAccumulator)) {
        warnOnce(
          `legacy transform part "${part}" is dropped because "transform" owns the property`
        )
      }
    }
    state.transformAccumulator ||= createTransformAccumulator()
    addTransformValue(state.transformAccumulator, property, value)
    return
  }

  // a lifecycle transition must outrank a base transition class while the
  // enter or exit clause is active. pseudo transitions stay class-selected.
  if (
    property === 'transition' &&
    condition & 12 &&
    !state.staticConfig.isHOC &&
    state.styleProps.isAnimated
  ) {
    streamWriteInline(state, property, value, cursor, originalValue, false, -1, true)
    return
  }

  const shouldPromoteAnimatedStyle =
    canGenerateCSS &&
    !condition &&
    !state.flatShouldDoClasses &&
    !state.styleProps.noMergeStyle &&
    state.styleProps.isAnimated &&
    state.animationDriver?.inputStyle === 'css' &&
    property in nonAnimatableStyleProps

  if (canGenerateCSS && (state.flatShouldDoClasses || shouldPromoteAnimatedStyle)) {
    writeStyleRecord(
      state,
      property,
      value,
      cursor,
      originalValue,
      shouldPromoteAnimatedStyle ? recordCSS : 0
    )
    return
  }

  streamWriteInline(state, property, value, cursor, originalValue)
}

function numericUnitValue(value: string, first: string, second: string): number {
  return value.length > first.length && (value.endsWith(first) || value.endsWith(second))
    ? +value.slice(0, -first.length)
    : NaN
}

function resolveNumericValue(value: string): string | number {
  let numeric = numericUnitValue(value, 'px', 'dp')
  return isFinite(numeric) ? numeric : isFinite((numeric = +value)) ? numeric : value
}

function emitBorder(
  state: GetStyleState,
  property: string,
  raw: string,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    (property === 'borderBlock' || property === 'borderInline')
  ) {
    if (!isProd && process.env.NODE_ENV === 'development') {
      warnOnce(`RN has no logical border shorthand "${property}"; dropping it`)
    }
    return
  }
  const parts = classifyBorderComponents(raw, property === 'outline')
  if (process.env.THESTRALUI_TARGET === 'native' && property !== 'outline') {
    nativeBorderComponents(parts)
  }
  let { width, style, color } = parts
  if (style === 'none' && width === undefined) width = '0'
  if (process.env.THESTRALUI_TARGET === 'native' && width !== undefined) {
    // native width props want numbers; the CSS keywords map to their
    // user-agent px values (px so they convert instead of resolving as tokens)
    if (width === 'thin') width = '1px'
    else if (width === 'medium') width = '3px'
    else if (width === 'thick') width = '5px'
  }
  const targets = borderTargets[property]
  const prefix = property === 'outline' ? 'outline' : 'border'
  if (
    style !== undefined &&
    process.env.THESTRALUI_TARGET === 'native' &&
    property === 'border'
  ) {
    emitProperty(state, 'borderStyle', style, cursor, originalValue, contextOnly)
  }
  for (const target of targets) {
    const propBase = `${prefix}${target}`
    if (width !== undefined) {
      emitResolved(state, `${propBase}Width`, width, cursor, originalValue, contextOnly)
    }
    if (
      style !== undefined &&
      !(process.env.THESTRALUI_TARGET === 'native' && property === 'border')
    ) {
      emitProperty(state, `${propBase}Style`, style, cursor, originalValue, contextOnly)
    }
    if (color !== undefined) {
      emitResolved(state, `${propBase}Color`, color, cursor, originalValue, contextOnly)
    }
  }
}

function emitTextDecoration(
  state: GetStyleState,
  raw: string,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  const parts = splitComponents(raw)
  const combined =
    process.env.THESTRALUI_TARGET === 'native' &&
    parts.includes('underline') &&
    parts.includes('line-through')
  for (const part of parts) {
    if (combined && (part === 'line-through' || part === 'underline')) continue
    const property =
      part === 'solid' ||
      part === 'double' ||
      part === 'dotted' ||
      part === 'dashed' ||
      part === 'wavy'
        ? 'textDecorationStyle'
        : part === 'underline' ||
            part === 'overline' ||
            part === 'line-through' ||
            part === 'none'
          ? 'textDecorationLine'
          : 'textDecorationColor'
    emitResolved(state, property, part, cursor, originalValue, contextOnly)
  }
  if (combined)
    emitResolved(
      state,
      'textDecorationLine',
      'underline line-through',
      cursor,
      originalValue,
      contextOnly
    )
}

function emitResolved(
  state: GetStyleState,
  property: string,
  raw: string,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  emitProperty(
    state,
    property,
    resolveValue(state, property, raw),
    cursor,
    originalValue,
    contextOnly
  )
}

function resolveValue(
  state: GetStyleState,
  property: string,
  raw: any,
  nativeColors?: Map<string, unknown>
) {
  let value =
    typeof raw === 'string'
      ? getConfigRevisionState(state.conf).configuredValue(
          state,
          property,
          raw,
          true,
          nativeColors
        )
      : raw
  if (
    (process.env.THESTRALUI_TARGET === 'native' || !state.flatShouldDoClasses) &&
    typeof value === 'string' &&
    value !== '' &&
    property !== 'lineHeight'
  ) {
    value = resolveNumericValue(value)
  }
  return value
}

function emitWebTextShadow(
  state: DirectState,
  property: string,
  value: any,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  const base = (state.flatTextShadow ||= {})
  const emit = (condition: Condition | null, parts: Record<string, any>) => {
    const color = parts.textShadowColor ?? base.textShadowColor
    if (!color) return
    emitProperty(
      state,
      'textShadow',
      webShadow(
        parts.textShadowOffset ?? base.textShadowOffset,
        parts.textShadowRadius ?? base.textShadowRadius,
        color
      ),
      condition,
      originalValue,
      contextOnly
    )
  }
  if (cursor) {
    const shadows = (state.flatConditionalTextShadows ||= new Map())
    const parts = shadows.get(cursor) ?? {}
    shadows.set(cursor, parts)
    parts[property] = value
    emit(cursor, parts)
  } else {
    // A later base offset or radius also applies to existing conditional
    // colors, but a conditional part must never leak into the base shadow.
    base[property] = value
    emit(null, base)
    state.flatConditionalTextShadows?.forEach((parts, condition) =>
      emit(condition, parts)
    )
  }
}

function emitValue(
  state: GetStyleState,
  property: string,
  raw: any,
  cursor: Condition | null,
  originalValue: any,
  contextOnly: boolean
) {
  const condition = cursor ? cursor[conditionValue] : 0
  const grammar = getConfigRevisionState(state.conf)

  if (raw === 'safe') {
    const expanded = grammar.expandSafeArea(
      property,
      state.props.direction ?? state.style?.direction,
      state.context?.insets
    )
    if (expanded) {
      state.flatUsesSafeArea = true
      for (const [key, inset] of expanded) {
        emitValue(state, key, inset, cursor, originalValue, contextOnly)
      }
      return
    }
  }

  if (process.env.THESTRALUI_TARGET === 'web') {
    property = webStyleProperty(property)
    if (property === 'backdropFilter') {
      emitValue(state, 'WebkitBackdropFilter', raw, cursor, originalValue, contextOnly)
    }
  }

  if (isVariable(raw)) {
    raw = resolveVariableValue(property, raw, state.styleProps.resolveValues)
    if (property === 'lineHeight') {
      emitProperty(state, property, raw, cursor, originalValue, contextOnly)
      return
    }
  }

  if (
    typeof raw === 'string' &&
    (property === 'transition' || property === 'transitionProperty')
  ) {
    raw = grammar.normalizeTransition(raw)
  }

  if (
    (property === 'borderWidth' ||
      property === 'borderTopWidth' ||
      property === 'borderRightWidth' ||
      property === 'borderBottomWidth' ||
      property === 'borderLeftWidth') &&
    state.styleProps.noNormalize !== false
  ) {
    const target =
      process.env.THESTRALUI_TARGET === 'native'
        ? 'borderStyle'
        : property.slice(0, -5) + 'Style'
    writeStyleRecord(state, target, 'solid', cursor, originalValue, recordDefault)
  }

  const propertyKind = grammar.propertyKind(property)
  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    propertyKind >= 7 &&
    typeof raw === 'string'
  ) {
    const composite = grammar.compositeValue(
      property,
      raw,
      state,
      grammar.configuredValue
    )
    if (composite !== undefined) {
      emitProperty(state, property, composite, cursor, originalValue, contextOnly)
      return
    }
  }
  if (propertyKind === 5) {
    const value =
      typeof raw === 'string' ? grammar.configuredValue(state, property, raw) : raw
    if (canGenerateCSS && state.flatShouldDoClasses && !condition) {
      state.transformAccumulator ||= createTransformAccumulator()
      addTransformValue(state.transformAccumulator, property, value)
    } else if (condition && canGenerateCSS && state.flatShouldDoClasses) {
      emitProperty(
        state,
        'transform',
        `${property}(${value})`,
        cursor,
        originalValue,
        contextOnly
      )
    } else {
      streamWriteInline(state, property, value, cursor, originalValue, true)
    }
    return
  }

  if (process.env.THESTRALUI_TARGET === 'web') {
    const webShadowPart = propertyKind < 5 ? propertyKind : 0
    if (webShadowPart || propertyKind === 6) {
      const value =
        typeof raw === 'string' ? grammar.configuredValue(state, property, raw) : raw
      if (state.styleProps.noNormalize !== false) {
        if (webShadowPart) {
          const shadow = ((state as DirectState).flatWebShadow ||= [])
          shadow[webShadowPart - 1] = value
          shadow[4] = ++frameSequence
          shadow[5] = originalValue
          shadow[6] = contextOnly
        } else {
          emitWebTextShadow(
            state as DirectState,
            property,
            value,
            cursor,
            originalValue,
            contextOnly
          )
        }
      } else {
        streamWriteInline(state, property, value, cursor, originalValue, true, -1, true)
      }
      return
    }
  }

  if (property === 'transform') {
    if (canGenerateCSS && state.flatShouldDoClasses && Array.isArray(raw)) {
      raw = transformsToString(raw)
    }
    if (
      typeof raw === 'string' &&
      (process.env.THESTRALUI_TARGET === 'native' ||
        (!state.flatShouldDoClasses && state.animationDriver?.inputStyle === 'value'))
    ) {
      const transform = parseNativeTransform(raw)
      if (transform) {
        emitProperty(state, property, transform, cursor, originalValue, contextOnly)
        return
      }
    }
  }

  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    typeof raw === 'string' &&
    borderTargets[property]
  ) {
    emitBorder(state, property, raw, cursor, originalValue, contextOnly)
    return
  }
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    typeof raw === 'string' &&
    property === 'textDecoration'
  ) {
    emitTextDecoration(state, raw, cursor, originalValue, contextOnly)
    return
  }
  if (typeof raw === 'string' && property === 'background') {
    const parts = splitComponents(raw)
    if (
      parts.length === 1 &&
      (!startsValueFunction(parts[0]) ||
        (process.env.THESTRALUI_TARGET === 'native' &&
          classifyBorderComponents(parts[0]).color))
    ) {
      emitResolved(state, 'backgroundColor', parts[0], cursor, originalValue, contextOnly)
      return
    }
    if (process.env.THESTRALUI_TARGET === 'native') {
      if (!isProd && process.env.NODE_ENV === 'development') {
        warnOnce(`native background cannot represent "${raw}"; dropping it`)
      }
      return
    }
  }

  if (
    property === 'x' ||
    property === 'y' ||
    property === 'scale' ||
    property === 'scaleX' ||
    property === 'scaleY' ||
    property === 'rotate'
  ) {
    let value =
      typeof raw === 'string' ? grammar.configuredValue(state, property, raw) : raw
    if (
      (process.env.THESTRALUI_TARGET === 'native' || !state.flatShouldDoClasses) &&
      typeof value === 'string' &&
      !value.startsWith(THEME_REF_PREFIX)
    ) {
      if (
        property === 'rotate' &&
        !isFinite(numericUnitValue(value, 'deg', 'rad')) &&
        (process.env.THESTRALUI_TARGET === 'native' || !startsValueFunction(value))
      ) {
        if (!isProd && process.env.NODE_ENV === 'development') {
          warnOnce(
            `native transform "${property}" cannot represent "${value}"; dropping it`
          )
        }
        if (condition & 1) {
          removeTransformValue(state.transformAccumulator, property)
          writeStyleRecord(state, property, undefined, cursor, undefined, recordRetract)
        }
        return
      }
      value = resolveNumericValue(value)
    }
    if (!canGenerateCSS || !state.flatShouldDoClasses) {
      emitProperty(state, property, value, cursor, originalValue, contextOnly)
      return
    }
    writeWebTransform(
      state,
      property,
      value,
      cursor,
      originalValue,
      contextOnly,
      emitProperty
    )
    return
  }

  if (
    property === 'borderRadius' &&
    process.env.THESTRALUI_TARGET === 'web' &&
    !state.flatShouldDoClasses &&
    !condition
  ) {
    if (typeof raw === 'string') {
      emitResolved(state, property, raw, cursor, originalValue, contextOnly)
    } else {
      emitProperty(state, property, raw, cursor, originalValue, contextOnly)
    }
    return
  }

  const nativeColors =
    process.env.THESTRALUI_TARGET === 'native' &&
    typeof raw === 'string' &&
    (property === 'backgroundImage' ||
      property === 'boxShadow' ||
      property === 'textShadow')
      ? new Map<string, unknown>()
      : undefined
  let value: any = resolveValue(state, property, raw, nativeColors)
  if (
    canGenerateCSS &&
    state.flatShouldDoClasses &&
    property === 'boxShadow' &&
    !condition
  ) {
    ;(state as DirectState).flatBoxShadow = value
    ;(state as DirectState).flatBoxShadowSequence = frameSequence + 1
  }

  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    typeof value === 'string' &&
    (property === 'backgroundImage' ||
      property === 'boxShadow' ||
      property === 'textShadow')
  ) {
    const parsed = parseNativeStyle(property, value, nativeColors)
    if (parsed) {
      if (property === 'textShadow') {
        for (const [key, parsedValue] of parsed) {
          emitProperty(state, key, parsedValue, cursor, originalValue, contextOnly)
        }
      } else {
        emitProperty(
          state,
          property === 'backgroundImage' ? 'experimental_backgroundImage' : property,
          parsed,
          cursor,
          originalValue,
          contextOnly
        )
      }
      return
    }
    // unmapped css names cannot become native host styles.
    if (property === 'backgroundImage' || property === 'textShadow') return
  }

  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    property === 'fontVariant' &&
    typeof value === 'string'
  ) {
    const variants: string[] = []
    let start = 0
    for (let index = 0; index <= value.length; index++) {
      const code = index === value.length ? 32 : value.charCodeAt(index)
      if (code !== 44 && code > 32) continue
      if (start < index) variants.push(value.slice(start, index))
      start = index + 1
    }
    value = variants
  }

  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    !state.styleProps.noExpand &&
    property === 'flex' &&
    typeof value === 'number'
  ) {
    value = webFlex(value, state.conf.settings.styleCompat)
  }

  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    !cursor &&
    !state.styleProps.noExpand
  ) {
    const logicals = nativeShorthandLogicals[property]
    const slots = (state as DirectState).flatSlots
    if (logicals && slots) {
      for (let index = 0; index < logicals.length; index++) {
        const list = slots.get(logicals[index])
        if (!list) continue
        // only the unconditional records: a media or pseudo longhand still
        // wins while its clause is active, the same as on web
        for (let entry = list.length; entry--; ) {
          if (list[entry][3] === '') list.splice(entry, 1)
        }
        if (!list.length) clearDirectStyle(state, logicals[index])
      }
    }
  }

  const expanded =
    process.env.THESTRALUI_TARGET === 'native' && !state.styleProps.noExpand
      ? expandStyle(property, value, state.conf.settings.styleCompat || 'react-native')
      : null
  if (!expanded) {
    emitProperty(state, property, value, cursor, originalValue, contextOnly)
    return
  }

  // an expansion that already computed distinct per-slot values (direction,
  // visibility) is used as-is; only a same-value fan-out (margin, padding)
  // distributes the raw string parts per css slot order
  if (
    typeof raw === 'string' &&
    expanded.length > 1 &&
    expanded.every((entry) => entry[1] === expanded[0][1])
  ) {
    const parts = splitComponents(raw)
    if (parts.length > 0 && parts.length <= (expanded.length === 4 ? 4 : 2)) {
      for (let index = 0; index < expanded.length; index++) {
        const partIndex =
          index === 0 || parts.length === 1
            ? 0
            : index === 1 || (index === 3 && parts.length < 4)
              ? 1
              : index === 2 && parts.length < 3
                ? 0
                : index
        emitResolved(
          state,
          expanded[index][0],
          parts[partIndex],
          cursor,
          originalValue,
          contextOnly
        )
      }
      return
    }
  }
  for (let index = 0; index < expanded.length; index++) {
    emitProperty(
      state,
      expanded[index][0],
      expanded[index][1],
      cursor,
      originalValue,
      contextOnly
    )
  }
}

type ConditionalValueSink = (payload: any, condition: unknown, source: any) => void

function emitConditionalValue(
  state: GetStyleState,
  property: string,
  payload: any,
  condition: Condition | null,
  source: any,
  sink: ConditionalValueSink | null,
  mode: number,
  contextOnly: boolean
) {
  if (sink) {
    sink(payload, condition, source)
  } else if (condition) {
    emitUnderCondition(
      state,
      property,
      payload,
      condition,
      mode === 2 || state.staticConfig.isHOC || state.styleProps.stylePieceEntries
        ? payload
        : undefined,
      contextOnly,
      mode,
      source
    )
  } else {
    emitValue(state, property, payload, null, payload, contextOnly)
  }
}

export function walkConditionalValue(
  state: GetStyleState,
  property: string,
  value: any,
  parent: unknown,
  sink: ConditionalValueSink | null,
  warnMode = 0,
  contextOnly = false
) {
  const parentCondition = (parent as Condition) || null
  let hasBase = false
  let conditions = 0
  let lastPayload = ''
  if (typeof value === 'string') {
    const parsed = getConfigRevisionState(state.conf).parseFlatValue(value)
    const [segments, failure, failureIndex] = parsed
    if (!isProd && process.env.NODE_ENV === 'development') {
      const syntax = getSetting('styleValueSyntax')
      if (syntax === 'object') {
        const hasClause =
          segments.length > 5 ||
          (segments.length >= 5 && segments[2] !== -1) ||
          value.includes(':')
        if (hasClause) {
          warnOnce(
            `syntax:string:${property}=${value}`,
            `string syntax is disabled by config (styleValueSyntax: 'object'); received "${property}=${value}"`
          )
        }
      }
    }
    // the parse result is cached per authored string, so its payload and chain
    // substrings can be too. without this every render of every element re-slices
    // the same pieces out of the same value
    let slices = parsedSlices.get(parsed)
    if (slices === undefined) parsedSlices.set(parsed, (slices = []))
    const chainCount = segments.length / 5 - 1
    if (property === 'aspectRatio' && chainCount === 1) {
      const left = +value.slice(segments[7], segments[8])
      const right = +value.slice(segments[5], segments[6])
      if (left > 0 && right > 0 && isFinite(left) && isFinite(right)) {
        return false
      }
    }
    // base segments emit before conditional ones regardless of authored order:
    // the program's own base is what transfers slot ownership, so it must land
    // before its clauses, and clause order independence is already the contract
    for (let index = 0; index < segments.length; index += 5) {
      const start = segments[index]
      const end = segments[index + 1]
      const flags = segments[index + 4]
      if (!(flags & 1)) continue
      if (start === end) continue
      if (flags & 2) {
        const payload = (slices[index] ??= value.slice(start, end))
        emitConditionalValue(
          state,
          property,
          payload,
          parentCondition,
          payload,
          sink,
          warnMode,
          contextOnly
        )
        hasBase = true
      } else if (
        !isProd &&
        process.env.NODE_ENV !== 'production' &&
        warnMode &&
        !chainCount &&
        (failure === 'invalid-character' || failure === 'stray-comment-close')
      ) {
        emitConditionalValue(
          state,
          property,
          value,
          parentCondition,
          value,
          sink,
          warnMode,
          contextOnly
        )
        hasBase = true
      } else if (warnMode) {
        warnScanFailure(property, value, failure, failureIndex)
      }
    }
    let lastPayloadStart = 0
    for (let index = 0; index < segments.length; index += 5) {
      const start = segments[index]
      const end = segments[index + 1]
      const flags = segments[index + 4]
      if (flags & 1) continue
      if (!(flags & 4) || !(flags & 2)) {
        if (warnMode) warnScanFailure(property, value, failure, failureIndex)
        continue
      }
      lastPayloadStart = start
      if (start === end) {
        if (warnMode && !isProd && process.env.NODE_ENV === 'development') {
          warnRefusedValue(property, value, 'a conditional clause has no value')
        }
        continue
      }
      const cursor = conditionFromKey(
        state,
        (slices[index + 2] ??= value.slice(segments[index + 2], segments[index + 3])),
        parentCondition
      )
      conditions |= cursor[conditionValue]
      if (cursor[conditionValue] & conditionResolvedFlag || warnMode) {
        emitConditionalValue(
          state,
          property,
          (slices[index] ??= value.slice(start, end)),
          cursor,
          value,
          sink,
          warnMode,
          contextOnly
        )
      }
    }
    if (!isProd && process.env.NODE_ENV !== 'production')
      lastPayload = value.slice(lastPayloadStart)
  } else {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      isVariable(value) ||
      !classifyConditionalObject(value, state)
    ) {
      return false
    }
    if (!isProd && process.env.NODE_ENV === 'development') {
      const syntax = getSetting('styleValueSyntax')
      if (syntax === 'string') {
        warnOnce(
          `syntax:object:${property}=${JSON.stringify(value)}`,
          `object-form conditional syntax is disabled by config (styleValueSyntax: 'string'); received "${property}"`
        )
      }
    }
    if (value.default != null) {
      emitConditionalValue(
        state,
        property,
        value.default,
        parentCondition,
        value.default,
        sink,
        warnMode,
        contextOnly
      )
      hasBase = true
    }
    for (const key in value) {
      if (key === 'default' || value[key] == null) continue
      const cursor = conditionFromKey(state, key, parentCondition)
      conditions |= cursor[conditionValue]
      if (cursor[conditionValue] & conditionResolvedFlag || warnMode) {
        emitConditionalValue(
          state,
          property,
          value[key],
          cursor,
          value[key],
          sink,
          warnMode,
          contextOnly
        )
      }
    }
  }

  if (
    warnMode &&
    !isProd &&
    process.env.NODE_ENV === 'development' &&
    typeof value === 'string' &&
    !hasBase &&
    conditions &&
    getConfigRevisionState(state.conf).tokenCategory(property) &&
    getConfigRevisionState(state.conf).propertyKind(property) !== 8 &&
    property !== 'boxShadow' &&
    property !== 'textShadow' &&
    property !== 'fontFamily' &&
    property !== 'gap' &&
    splitComponents(lastPayload).length > 1
  ) {
    warnOnce(
      `${property}="${value}" has multiple values after its first conditional. Write the base value before the first conditional.`
    )
  }
  if (warnMode === 1 && conditions & 12 && !hasBase) {
    // a property whose only values are lifecycle clauses has no resting value,
    // so synthesize the CSS initial as its base. the styled HOC is usually the
    // only pass that ever walks the authored value (the leaf receives captured
    // slots), so this cannot be left to whichever pass renders inline. a lower
    // tier that owns the property (a styled default) is the resting value
    // already, so don't stamp over it
    const resting =
      property === 'opacity' || property.startsWith('scale')
        ? 1
        : property === 'rotate'
          ? '0deg'
          : property === 'x' || property === 'y'
            ? 0
            : null
    // a transform is emitted under its composition key on the class path, so
    // the ownership check has to ask about that key. asking for the authored
    // name always misses there and stamps this base over the styled default
    // that already owns the property, dropping its lifecycle clauses with it
    const layers = (state as DirectState).flatPropertyLayers
    const owned =
      !canGenerateCSS || !state.flatShouldDoClasses
        ? layers?.has(property)
        : property === 'scale'
          ? layers?.has('--t-scale-x') || layers?.has('--t-scale-y')
          : layers?.has(
              property === 'x'
                ? '--t-x'
                : property === 'y'
                  ? '--t-y'
                  : property === 'scaleX'
                    ? '--t-scale-x'
                    : property === 'scaleY'
                      ? '--t-scale-y'
                      : property
            )
    if (resting !== null && !owned) {
      emitConditionalValue(
        state,
        property,
        resting,
        parentCondition,
        resting,
        sink,
        warnMode,
        contextOnly
      )
    }
  }
  return true
}

function contributeValue(
  state: GetStyleState,
  property: string,
  value: any,
  originalValue?: any,
  contextOnly = false,
  condition?: Condition | string
) {
  // every style source shares this path, including style objects and resolvers.
  if (
    !contextOnly &&
    isRemovedVendorStyleProp(property) &&
    !(state.staticConfig.validStyles && property in state.staticConfig.validStyles)
  ) {
    return
  }
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    !contextOnly &&
    !(property in getComponentStyleProps(state.staticConfig)) &&
    property in stylePropsAll
  ) {
    return
  }
  if (condition !== undefined) {
    const directState = state as DirectState
    const parent = (directState.flatPass?.[passParentCursor] as Condition) || null
    // compose the incoming condition over any live parent condition by
    // re-parsing its canonical key; a frontend hands authored text directly
    let effective: Condition
    if (typeof condition === 'string') {
      effective = conditionFromKey(state, condition, parent)
    } else if (parent) {
      effective = conditionFromKey(state, condition[conditionKey], parent)
      if (!(condition[conditionValue] & conditionResolvedFlag)) {
        setConditionUnresolved(effective)
      }
      commitCondition(effective)
    } else {
      effective = condition
    }
    if (
      typeof value !== 'string' &&
      walkConditionalValue(state, property, value, effective, null, 2, contextOnly)
    ) {
      return true
    }
    emitUnderCondition(
      state,
      property,
      value,
      effective,
      originalValue,
      contextOnly,
      2,
      value
    )
    return true
  }
  const compositeKind =
    process.env.THESTRALUI_TARGET === 'web'
      ? getConfigRevisionState(state.conf).propertyKind(property)
      : 0
  if (
    compositeKind > 0 &&
    compositeKind < 6 &&
    ((typeof value === 'string' && value.indexOf(':') !== -1) ||
      (value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !isVariable(value) &&
        classifyConditionalObject(value, state)))
  ) {
    if (!isProd && process.env.NODE_ENV === 'development') {
      warnOnce(`conditional "${property}" needs its composite property; dropping it`)
    }
    return true
  }
  const parent =
    ((state as DirectState).flatPass?.[passParentCursor] as Condition) || null
  if (walkConditionalValue(state, property, value, parent, null, 1, contextOnly))
    return true
  if (value != null) {
    emitAtParentCondition(state, property, value, originalValue ?? value, contextOnly)
    return true
  }
  return false
}

function clearDirectStyle(state: GetStyleState, property: string) {
  if (process.env.THESTRALUI_TARGET === 'native' && property === 'lineHeight')
    state.nativeLineHeight = undefined
  const direct = state as DirectState
  if (direct.flatDynamicColors) delete direct.flatDynamicColors[property]
  if (process.env.THESTRALUI_TARGET === 'web') property = webStyleProperty(property)
  const propertyKind = getConfigRevisionState(state.conf).propertyKind(property)
  const atomicKey = property.startsWith('transition')
    ? 'transition'
    : propertyKind > 0 && propertyKind < 5
      ? 'boxShadow'
      : propertyKind === 6
        ? 'textShadow'
        : propertyKind === 5
          ? 'transform'
          : property
  const slot = process.env.THESTRALUI_TARGET === 'web' ? styleSlot(atomicKey) : atomicKey
  direct.flatAtomics?.delete(slot)
  if (direct.flatSlots) {
    // a slot groups related properties under one atomic class. clearing a
    // longhand removes only its records, and so does clearing `flex`, which
    // shares its slot with flexDirection and flexWrap: <XStack flex={undefined} />
    // keeps the styled row
    if (slot !== atomicKey || atomicKey === 'flex') {
      const entries = direct.flatSlots.get(slot)
      if (entries) {
        for (let index = entries.length; index--; ) {
          if (entries[index][0] === atomicKey) entries.splice(index, 1)
        }
        if (!entries.length) direct.flatSlots.delete(slot)
      }
    }
    if (atomicKey !== 'flex') direct.flatSlots.delete(atomicKey)
  }
  if (atomicKey === 'transform') state.transformAccumulator = undefined
  if (state.style) delete state.style[atomicKey as keyof TextStyle]
  delete state.classNames[atomicKey]
  delete state.classNames[slot]
}

export function emitVariantStyle(
  state: GetStyleState,
  key: string,
  value: any,
  original: any,
  condition: unknown,
  disabled: boolean
) {
  const pass = (state as DirectState).flatPass!
  // an explicit caller value for a defaulted variant is authoritative: a
  // nested re-assignment of that variant from ANOTHER variant's output is
  // dropped, so a default like unstyled=false cannot overwrite a caller size.
  // a variant re-emitting its own key (fontFamily -> getFontSized ->
  // { fontFamily }) is that caller value being applied, so it passes
  if (
    key !== pass[passMapSourceKey] &&
    (state as DirectState).flatCallerVariantKeys?.has(key)
  ) {
    return
  }
  if ((state as DirectState).flatStyleStaticConfig!.styledContextKeys?.has(key)) {
    ;(state.overriddenContextProps ||= {})[key] = (state.originalContextPropValues ||=
      {})[key] = original
  }
  const parent = pass[passParentCursor]
  const parentVariantOutput = pass[passVariantOutput]
  pass[passParentCursor] = condition
  pass[passVariantOutput] = true
  contributeProp(pass, key, value, original, disabled)
  pass[passParentCursor] = parent
  pass[passVariantOutput] = parentVariantOutput
}

// handles finding and resolving the fontFamily to the token name
// this is used as `font_[name]` in className for nice css variable support
function getFontFamilyFromNameOrVariable(input: any, conf: ThestralUIInternalConfig) {
  if (isVariable(input)) {
    const val = variableToFontNameCache.get(input)
    if (val) return val
    for (const key in conf.fontsParsed) {
      const familyVariable = conf.fontsParsed[key].family
      if (isVariable(familyVariable)) {
        variableToFontNameCache.set(familyVariable, key)
        if (familyVariable === input) {
          return key
        }
      }
    }
  } else if (typeof input === 'string' && input in conf.fontsParsed) {
    return input
  }
}

const variableToFontNameCache = new WeakMap<Variable, string>()

// the prop -> token-category tables live in their own module; re-exported
// here because they have always been part of this module's public surface
export * from './tokenCategories'
