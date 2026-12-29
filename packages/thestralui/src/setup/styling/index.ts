export {
  ComponentContext,
  useConfiguration,
} from '@thestralui/ui/styling/ComponentContext'
export { GroupContext } from '@thestralui/ui/styling/GroupContext'

export {
  isEqualShallow,
  mergeIfNotShallowEqual,
  useCreateShallowSetState,
  type CallbackSetState,
} from '@thestralui/ui/styling/state/is-equal-shallow'
export { _withStableStyle } from '@thestralui/ui/styling/compiled/_withStableStyle'
export { _withNativeStyle } from '@thestralui/ui/styling/compiled/_withNativeStyle'
export { createComponent } from '@thestralui/ui/styling/createComponent'
export { createStyledContext } from '@thestralui/ui/styling/createStyledContext'
export { getCSSStylesAtomic } from '../platform/ui/styling/getCSSStylesAtomic'
export { getExpandedShorthand } from '@thestralui/ui/styling/getExpandedShorthands'
export { formatDiagnostic } from '@thestralui/ui/runtime/formatDiagnostic'
export {
  getStyleStaticConfig,
  getSplitStyles,
  isValidStyleKey,
} from '@thestralui/ui/styling/getSplitStyles'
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
export { isThestralUIComponent } from '@thestralui/ui/styling/isThestralUIComponent'
export { isThestralUIElement } from '@thestralui/ui/styling/isThestralUIElement'
export { useHighContrast } from '../platform/ui/styling/theme/useHighContrast'
export { useReducedMotion } from '@thestralui/ui/styling/motion/useReducedMotion'
export { matchMedia, setupMatchMedia } from '../platform/web/environment/matchMedia'
export { mergeProps } from '@thestralui/ui/styling/mergeProps'
export { mergeSlotStyleProps } from '@thestralui/ui/styling/mergeSlotStyleProps'
export {
  splitStyleProps,
  type SplitStylePropsFilter,
  type SplitStylePropsFilterCallback,
  type SplitStylePropsOptions,
  type SplitStylePropsResult,
} from '@thestralui/ui/styling/splitStyleProps'
export { normalizeColor } from '../platform/core/style/to-css/normalizeColor'
export { normalizeStyle } from '@thestralui/ui/styling/normalizeStyle'
export {
  hasNativeRadiusDrawing,
  resolveNativeRadii,
} from '@thestralui/ui/styling/nativeRadii'
export { resolveTextMetrics } from '@thestralui/ui/styling/typography/nativeTextMetrics'
export {
  defaultSizing,
  resolveSizing,
  type ResolvedSizing,
  type SizingEnv,
} from '@thestralui/ui/styling/resolveSizing'
export { containsThemeRef, themeRefKey } from '@thestralui/core/theme/themeRef'
export { getStyleTags } from '@thestralui/web/server/style-tags'

export { createFont } from '@thestralui/ui/styling/createFont'
export { fluid, type FluidOptions } from '@thestralui/core/style/expand/fluid'
export {
  createChangeEventDetails,
  type ThestralUIChangeEventDetails,
  type ThestralUIEventDetails,
} from '@thestralui/ui/styling/eventDetails'
export { createStyledHOC } from '@thestralui/ui/styling/createStyledHOC'
export { createShorthands } from '@thestralui/core/style/expand/createShorthands'
export { createThestralUI, installThestralUIConfig } from '../createThestralUI'
export { createTokens } from '@thestralui/ui/styling/createTokens'
export {
  createVariable,
  createCSSVariable,
  getVariable,
  getVariableValue,
  isVariable,
  px,
  variableToString,
} from '@thestralui/ui/styling/createVariable'
export { insertFont, updateFont } from '@thestralui/ui/styling/insertFont'
export { styled } from '@thestralui/ui/styling/styled'
export { style } from '@thestralui/ui/styling/style'
export { useStyle } from '@thestralui/ui/styling/useStyle'
export { ThestralUI } from './ThestralUI'

export type {
  RNTextProps,
  RNViewProps,
} from '@thestralui/ui/styling/types/RNExclusiveTypes'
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
} from '@thestralui/ui/styling/types/types'
export { stylePieceSymbol } from '@thestralui/ui/styling/types/types'

export type { GetRef } from '@thestralui/ui/styling/types/GetRef'
export {
  createRefComponent,
  type RefComponent,
  type RefProp,
  composeRefs,
  setRef,
  useComposedRefs,
} from '@thestralui/ui/runtime/refs/index'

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
} from '@thestralui/ui/styling/config'

export { setNonce } from './helpers/insertStyleRule'

export { useIsTouchDevice } from '@thestralui/ui/styling/useIsTouchDevice'
export {
  _disableMediaTouch,
  _mediaListenerStats,
  configureMedia,
  mediaKeyMatch,
  updateMediaListeners,
} from '@thestralui/ui/styling/media/useMedia'
export { useMedia } from '@thestralui/ui/styling/media/useMediaSubscription'
export { mediaObjectToString } from '@thestralui/ui/styling/media/mediaObjectToString'
export {
  getMedia,
  mediaQueryConfig,
  mediaState,
  setMediaState,
} from '@thestralui/ui/styling/media/mediaState'
export {
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  useAnimationDriver,
} from '@thestralui/ui/styling/motion/useAnimationDriver'
export { useTheme } from '@thestralui/ui/styling/theme/useTheme'
export { usePortalThemeState } from '@thestralui/ui/styling/theme/usePortalThemeState'
export { useThemeName, useThemeScheme } from '@thestralui/ui/styling/theme/useThemeName'
export {
  forceUpdateThemes,
  getThemeProviderChainSizes,
} from '@thestralui/ui/styling/theme/themeRegistry'
export { resolveThemeName } from '@thestralui/ui/styling/theme/resolveThemeName'

export { html } from '@thestralui/ui/styling/html/html'
export { Configuration } from '@thestralui/ui/styling/theme/Configuration'
export { ThestralUIRoot } from '@thestralui/ui/styling/theme/ThestralUIRoot'
export { FontLanguage } from '@thestralui/ui/styling/typography/FontLanguage'
export { Slot, Slottable } from '@thestralui/ui/styling/Slot'
export { ThestralUIProvider } from '@thestralui/ui/styling/theme/ThestralUIProvider'
export { Text } from '@thestralui/ui/styling/Text'
export { textStaticConfig } from '@thestralui/ui/styling/textStaticConfig'
export { Theme } from '@thestralui/ui/styling/theme/Theme'
export { ThemeProvider } from '@thestralui/ui/styling/theme/ThemeProvider'
export { View, type ViewProps, type ViewStyle } from '@thestralui/ui/styling/View'
export { viewStaticConfig } from '@thestralui/ui/styling/viewStaticConfig'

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
} from '../constants/index'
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
} from '../properties/index'
export {
  ClientOnly,
  ClientOnlyContext,
  useClientValue,
  useDidFinishSSR,
  useIsClientOnly,
} from '@thestralui/ui/runtime/hydration/index'
export { useEvent, useGet } from '@thestralui/ui/runtime/event/index'

export { hooks, setupHooks } from './setupHooks'

export { controlLabel } from '@thestralui/ui/behaviors/accessibility/controlLabel'
export { ControlInput } from '../platform/ui/styling/controlInput'
export { SystemLabel } from '../platform/ui/styling/systemLabel'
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
} from '../platform/ui/styling/systemComponents'
