export { ComponentContext, useConfiguration } from './contexts/ComponentContext'
export { GroupContext } from './contexts/GroupContext'

export {
  isEqualShallow,
  mergeIfNotShallowEqual,
  useCreateShallowSetState,
  type CallbackSetState,
} from '@thestralui/is-equal-shallow'
export { _withStableStyle } from './_withStableStyle'
export { _withNativeStyle } from './_withNativeStyle'
export { createComponent } from './createComponent'
export { createStyledContext } from './helpers/createStyledContext'
export { getCSSStylesAtomic } from './helpers/getCSSStylesAtomic'
export { getExpandedShorthand } from './helpers/getExpandedShorthands'
export { formatDiagnostic } from './helpers/formatDiagnostic'
export {
  getStyleStaticConfig,
  getSplitStyles,
  isValidStyleKey,
} from './helpers/getSplitStyles'
export {
  setNativeStyleEngine,
  getNativeStyleEngine,
  setNativeStyleEngineFlushListener,
  flushNativeStyleLinks,
  updateNativeStyleScope,
  removeNativeStyleScope,
  type NativeStyleEngine,
  type NativeStyleEngineSlots,
  type NativeViewStateUpdate,
} from './helpers/nativeStyleEngine'
export {
  autoVariables,
  getAutoVariableCSS,
  getMutatedAutoVariableCSS,
  mutatedAutoVariables,
} from './helpers/registerCSSVariable'
export { insertStyleRules, withCSSRequest } from './helpers/insertStyleRule'
export { isThestralUIComponent } from './helpers/isThestralUIComponent'
export { isThestralUIElement } from './helpers/isThestralUIElement'
export { useHighContrast } from './hooks/useHighContrast'
export { useReducedMotion } from './hooks/useReducedMotion'
export { matchMedia, setupMatchMedia } from './helpers/matchMedia'
export { mergeProps } from './helpers/mergeProps'
export { mergeSlotStyleProps } from './helpers/mergeSlotStyleProps'
export {
  splitStyleProps,
  type SplitStylePropsFilter,
  type SplitStylePropsFilterCallback,
  type SplitStylePropsOptions,
  type SplitStylePropsResult,
} from './helpers/splitStyleProps'
export { normalizeColor } from './helpers/normalizeColor'
export { normalizeStyle } from './helpers/normalizeStyle'
export { hasNativeRadiusDrawing, resolveNativeRadii } from './helpers/nativeRadii'
export { resolveTextMetrics } from './helpers/nativeTextMetrics'
export {
  defaultSizing,
  resolveSizing,
  type ResolvedSizing,
  type SizingEnv,
} from './helpers/resolveSizing'
export { containsThemeRef, themeRefKey } from './helpers/themeRef'
export { getStyleTags } from './helpers/wrapStyleTags'

export { createFont } from './createFont'
export { fluid, type FluidOptions } from './helpers/fluid'
export {
  createChangeEventDetails,
  type ThestralUIChangeEventDetails,
  type ThestralUIEventDetails,
} from './eventDetails'
export { createStyledHOC } from './createStyledHOC'
export { createShorthands } from './createShorthands'
export { createThestralUI, installThestralUIConfig } from './createThestralUI'
export { createTokens } from './createTokens'
export {
  createVariable,
  createCSSVariable,
  getVariable,
  getVariableValue,
  isVariable,
  px,
  variableToString,
} from './createVariable'
export { insertFont, updateFont } from './insertFont'
export { styled } from './styled'
export { style } from './style'
export { useStyle } from './hooks/useStyle'
export { ThestralUI } from './ThestralUI'

export type { ThestralUIBuildOptions } from '@thestralui/types'
export type { RNTextProps, RNViewProps } from './interfaces/RNExclusiveTypes'
export type {
  AllPlatforms,
  AnimatedNumberStrategy,
  AnimationDriver,
  AnimationDriverStub,
  AnimationDriverWithAnimatedNumbers,
  AnimatedTextChannel,
  NativeTextMetrics,
  AnimationsConfig,
  BorderValue,
  BoxShadowValue,
  Color,
  ColorScheme,
  ColorTokens,
  ComponentSize,
  CreateThestralUIConfig,
  CreateThestralUIProps,
  DebugProp,
  DisposeFn,
  FillInFont,
  FilterValue,
  FlatClauseString,
  FlatStyleObject,
  FlatStyleValue,
  Font,
  FontColorTokens,
  FontFamilyTokens,
  FontLanguages,
  FontLetterSpacingTokens,
  FontLineHeightTokens,
  FontSize,
  FontSizeTokens,
  FontStyleTokens,
  FontTokens,
  FontTransformTokens,
  FontWeightTokens,
  Fonts,
  GenericFont,
  GenericSizing,
  GenericStackVariants,
  GenericThestralUIConfig,
  GenericTextVariants,
  GenericVariables,
  GestureReponderEvent,
  GetAnimationKeys,
  GetBaseStyles,
  GetFinalProps,
  GetProps,
  GetStyleResult,
  GetThemeValueForKey,
  GetVariantProps,
  GroupNames,
  InferThestralUIConfig,
  InferStyleProps,
  Insets,
  LayoutEvent,
  LoadedComponents,
  Longhands,
  MatchMedia,
  Media,
  MediaQueries,
  MediaQueryKey,
  MediaQueryList,
  MediaQueryState,
  MediaStyleObject,
  Narrow,
  OnTransition,
  OutlineValue,
  PresenceContextProps,
  PresenceRegistration,
  PxValue,
  Radius,
  RadiusTokens,
  ReservedThemePropName,
  ResolveVariableAs,
  Role,
  Shorthands,
  Size,
  SizeKeys,
  SizeRecipe,
  SizeTokens,
  Space,
  SpaceTokens,
  SpaceValue,
  SplitStyleProps,
  StackNonStyleProps,
  StackStyleBase,
  StaticConfig,
  StaticComponentObject,
  StaticConfigPublic,
  StaticShapeStyle,
  StyleObject,
  StylePiece,
  StyleProp,
  StyledContext,
  StyledContextOptions,
  StyledHOCMergedProps,
  TamaDefer,
  ThestralUIBaseTheme,
  ThestralUIComponent,
  ThestralUIComponentPropsBaseBase,
  ThestralUIComponentState,
  ThestralUIConfig,
  ThestralUICustomConfig,
  ThestralUIElement,
  ThestralUIElementMethods,
  ThestralUIInternalConfig,
  ThestralUIProjectInfo,
  ThestralUIProviderProps,
  ThestralUISettings,
  ThestralUITextElement,
  ThestralUIWebElement,
  TextNonStyleProps,
  TextProps,
  TextStyle,
  TextStylePropsBase,
  ThemeDefinition,
  ThemeKeys,
  ThemeName,
  ThemeParsed,
  ThemeProps,
  ThemeProviderProps,
  ThemeState,
  ThemeTokens,
  ThemeValueFallback,
  Themes,
  Token,
  TokenCategories,
  Tokens,
  TokensParsed,
  TransitionEvent,
  TransitionKeys,
  TransitionProp,
  Try,
  TypeOverride,
  UnionableNumber,
  UnionableString,
  UniversalAnimatedNumber,
  UseAnimatedNumber,
  UseAnimatedNumberReaction,
  UseAnimatedNumberStyle,
  UseAnimatedNumbersStyle,
  UseMediaState,
  UsePresenceResult,
  Variable,
  VariableVal,
  VariableValGeneric,
  VariableValIn,
  WidthHeight,
  WithDeclaredVariants,
  WithFlatVariantValues,
  WithShorthands,
  WithThemeValues,
  ZIndex,
  ZIndexTokens,
} from './types'
export { stylePieceSymbol } from './types'

export type { GetRef } from './interfaces/GetRef'
export {
  createRefComponent,
  type RefComponent,
  type RefProp,
  composeRefs,
  setRef,
  useComposedRefs,
} from '@thestralui/compose-refs'

export {
  getConfig,
  getSetting,
  getStyleCompat,
  getThemes,
  getToken,
  getTokens,
  getTokenValue,
  loadAnimationDriver,
  setConfig,
  setupDev,
  updateConfig,
  type StyleCompat,
} from './config'

export { setNonce } from './helpers/insertStyleRule'

export { useIsTouchDevice } from './hooks/useIsTouchDevice'
export {
  _disableMediaTouch,
  _mediaListenerStats,
  configureMedia,
  mediaKeyMatch,
  updateMediaListeners,
} from './hooks/useMedia'
export { useMedia } from './hooks/useMediaSubscription'
export { mediaObjectToString } from './helpers/mediaObjectToString'
export {
  getMedia,
  mediaQueryConfig,
  mediaState,
  setMediaState,
} from './helpers/mediaState'
export {
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  useAnimationDriver,
} from './hooks/useAnimationDriver'
export { useTheme } from './hooks/useTheme'
export { usePortalThemeState } from './hooks/usePortalThemeState'
export { useThemeName, useThemeScheme } from './hooks/useThemeName'
export { forceUpdateThemes, getThemeProviderChainSizes } from './hooks/themeRegistry'
export { resolveThemeName } from './helpers/resolveThemeName'

export { html } from './dom/html'
export { Configuration } from './views/Configuration'
export { ThestralUIRoot } from './views/ThestralUIRoot'
export { FontLanguage } from './views/FontLanguage'
export { Slot, Slottable } from './views/Slot'
export { ThestralUIProvider } from './views/ThestralUIProvider'
export { Text } from './views/Text'
export { textStaticConfig } from './views/textStaticConfig'
export { Theme } from './views/Theme'
export { ThemeProvider } from './views/ThemeProvider'
export { View, type ViewProps, type ViewStyle } from './views/View'
export { viewStaticConfig } from './views/viewStaticConfig'

export {
  currentPlatform,
  getNativeCapabilities,
  onNativeControlFailure,
  resolveControl,
  nativeControlFailure,
  guardDrawnControl,
  validateNativeControls,
  getPlatformDriver,
  isAndroid,
  isBrowser,
  isChrome,
  isClient,
  isIos,
  isNativeDesktop,
  isServer,
  isTV,
  isTouchable,
  isWeb,
  isWebTouchable,
  setupPlatformDriver,
  supportsDynamicColorIOS,
  useIsomorphicLayoutEffect,
  type PlatformDriver,
  type PlatformDriverPseudoState,
} from '@thestralui/constants'
export {
  clamp,
  composeEventHandlers,
  cssShorthandLonghands,
  getThemeClassNames,
  nonAnimatableStyleProps,
  nonAnimatableWebTextProps,
  nonAnimatableWebViewProps,
  reservedThemeProps,
  shouldRenderNativePlatform,
  simpleHash,
  StyleObjectIdentifier,
  StyleObjectProperty,
  StyleObjectPseudo,
  StyleObjectRules,
  StyleObjectValue,
  stylePropsAll,
  stylePropsInput,
  stylePropsText,
  stylePropsTextOnly,
  stylePropsTransform,
  stylePropsUnitless,
  stylePropsView,
  tokenCategories,
  validStyles,
  webOnlyStylePropsText,
  webOnlyStylePropsView,
  withStaticProperties,
  type Combined,
  type EventHandler,
  type ExplicitNativePlatform,
  type NativePlatform,
  type NativeValue,
} from '@thestralui/helpers'
export {
  ClientOnly,
  ClientOnlyContext,
  useClientValue,
  useDidFinishSSR,
  useIsClientOnly,
} from '@thestralui/use-did-finish-ssr'
export { useEvent, useGet } from '@thestralui/use-event'

export { hooks, setupHooks } from './setupHooks'

export { controlLabel } from './controlLabel'
export { ControlInput } from './controlInput'
export { SystemLabel } from './systemLabel'
export {
  SystemControlFrame,
  SystemProgress,
  SystemDisclosure,
  SystemListItem,
  SystemEmpty,
  SystemShape,
  SystemTextPlaceholder,
  SystemSeparator,
  SystemCard,
  SystemTabs,
} from './systemComponents'
