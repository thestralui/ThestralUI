// @thestralui/ui — the unstyled, behavior-first primitive surface.
//
// This package is the home for "everything unstyled": the same component set
// `thestralui` exposes, but strictly behavior + structural styles (no theme colors,
// typography, padding scales, radii, borders, or shadows). `thestralui` layers
// the default v2-look skins on these primitives (styled default), and
// `thestralui/unstyled` re-exports this package.
//
// It intentionally omits `thestralui`'s app-bootstrap locals (createThestralUI,
// ThestralUIProvider, and the Anchor/EnsureFlexed/Fieldset/Text views); import those
// from `thestralui` itself.

export * from '@thestralui/spacer'
export * from '@thestralui/accordion'
export * from '@thestralui/adapt'
export * from '@thestralui/alert-dialog'
export * from '@thestralui/animate'
export * from '@thestralui/animate-presence'
export * from '@thestralui/avatar'
export * from '@thestralui/button'
export * from '@thestralui/card'
export * from '@thestralui/checkbox'
export * from '@thestralui/collapsible'
export * from '@thestralui/compose-refs'
export * from '@thestralui/create-context'
export * from '@thestralui/dialog'
export * from '@thestralui/font-size'
export * from '@thestralui/field'
export * from '@thestralui/form'
export * from '@thestralui/group'
export * from '@thestralui/react-native-media-driver'
export * from '@thestralui/helpers-thestralui'
export * from '@thestralui/image'
export * from '@thestralui/input'
export * from '@thestralui/label'
export * from '@thestralui/list-item'
export * from '@thestralui/menu'
export * from '@thestralui/context-menu'
export * from '@thestralui/create-menu'
export * from '@thestralui/popover'
export * from '@thestralui/popper'
export * from '@thestralui/portal'
export * from '@thestralui/progress'
export * from '@thestralui/radio-group'
export * from '@thestralui/scroll-view'
export * from '@thestralui/select'
export * from '@thestralui/separator'
export * from '@thestralui/shapes'
export * from '@thestralui/sheet'
export * from '@thestralui/slider'
export * from '@thestralui/spinner'
export * from '@thestralui/stacks'
export * from '@thestralui/switch'
export * from '@thestralui/tabs'
export * from '@thestralui/text'
export * from '@thestralui/theme'
export * from '@thestralui/toast'
export * from '@thestralui/toggle-group'
export * from '@thestralui/tooltip'
export * from '@thestralui/use-controllable-state'
export * from '@thestralui/use-debounce'
export * from '@thestralui/use-force-update'
export * from '@thestralui/element'
export * from '@thestralui/use-window-dimensions'
export * from '@thestralui/visually-hidden'

// Category-qualified tokens disambiguate names shared by multiple scales.
type TokenGroups = import('@thestralui/core').Tokens
export type SpecificTokens = {
  [K in keyof TokenGroups & string]: `${K}.${keyof TokenGroups[K] & (string | number)}`
}[keyof TokenGroups & string]

// since we overlap with ViewProps and potentially others
// lets be explicit on what gets exported
export type {
  TransitionKeys,
  TransitionProp,
  AnimatedNumberStrategy,
  UniversalAnimatedNumber,
  UseAnimatedNumber,
  UseAnimatedNumberReaction,
  UseAnimatedNumberStyle,
  UseAnimatedNumbersStyle,
  ColorTokens,
  CreateThestralUIConfig,
  CreateThestralUIProps,
  FontColorTokens,
  FontLanguages,
  FontLetterSpacingTokens,
  FontLineHeightTokens,
  FontFamilyTokens,
  FontSizeTokens,
  FontStyleTokens,
  FontTokens,
  FontTransformTokens,
  FontWeightTokens,
  GenericFont,
  GenericStackVariants,
  GenericThestralUIConfig,
  GenericTextVariants,
  GetAnimationKeys,
  GetProps,
  GetRef,
  GetThemeValueForKey,
  GroupNames,
  Longhands,
  Media,
  MediaQueries,
  MediaQueryState,
  GenericVariables,
  RadiusTokens,
  Shorthands,
  SizeTokens,
  SpaceTokens,
  SplitStylePropsFilter,
  SplitStylePropsFilterCallback,
  SplitStylePropsOptions,
  SplitStylePropsResult,
  StackNonStyleProps,
  ViewProps,
  StaticConfig,
  ThestralUIBaseTheme,
  ThestralUIBuildOptions,
  ThestralUIComponent,
  ThestralUIConfig,
  ThestralUICustomConfig,
  ThestralUIElement,
  ThestralUIInternalConfig,
  ThestralUIProviderProps,
  ThestralUISettings,
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  ThemeKeys,
  ThemeName,
  ThemeParsed,
  ThemeProps,
  Themes,
  ThemeTokens,
  ThemeValueFallback,
  Token,
  Tokens,
  TypeOverride,
  Variable,
  ZIndexTokens,
  ViewStyle,
  TextStyle,
} from '@thestralui/core'

export {
  ClientOnly,
  Configuration,
  ComponentContext,
  GroupContext,
  FontLanguage,
  // components
  Theme,
  View,
  // the raw, unstyled text primitive (no font scale) — the atomic pair for View
  // on the unstyled surface. Paragraph/SizableText (with the font scale) come
  // from @thestralui/text above.
  Text,
  createComponent,
  createFont,
  createShorthands,
  createStyledContext,
  createStyledHOC,
  createTokens,
  createVariable,
  getConfig,
  getMedia,
  getCSSStylesAtomic,
  getThemes,
  getToken,
  getTokenValue,
  getTokens,
  getVariable,
  getVariableValue,
  insertFont,
  setConfig,
  setupDev,
  _withStableStyle,
  // constants
  isBrowser,
  isChrome,
  isClient,
  isServer,
  isThestralUIComponent,
  isThestralUIElement,
  isTouchable,
  isVariable,
  isWeb,
  isWebTouchable,
  matchMedia,
  mediaObjectToString,
  mediaQueryConfig,
  mediaState,
  splitStyleProps,
  styled,
  // hooks
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  useAnimationDriver,
  useClientValue,
  useDidFinishSSR,
  useEvent,
  useGet,
  useIsTouchDevice,
  useIsomorphicLayoutEffect,
  useMedia,
  useConfiguration,
  useTheme,
  useThemeName,
  variableToString,
  withStaticProperties,
} from '@thestralui/core'
