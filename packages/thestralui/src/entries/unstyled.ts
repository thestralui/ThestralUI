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

export * from '@thestralui/ui/components/layout/spacer/index'
export * from '@thestralui/ui/components/data-display/accordion/index'
export * from '@thestralui/ui/components/overlays/adapt/index'
export * from '@thestralui/ui/components/overlays/alert-dialog/index'
export * from '../setup/behaviors/animate/index'
export * from '../setup/behaviors/animate-presence/index'
export * from '@thestralui/ui/components/media/avatar/index'
export * from '@thestralui/ui/components/actions/button/index'
export * from '@thestralui/ui/components/surfaces/card/index'
export * from '@thestralui/ui/components/forms/checkbox/index'
export * from '@thestralui/ui/components/data-display/collapsible/index'
export * from '@thestralui/ui/runtime/refs/index'
export * from '@thestralui/ui/hooks/create-context/index'
export * from '@thestralui/ui/components/overlays/dialog/index'
export * from '@thestralui/ui/styling/typography/size/index'
export * from '@thestralui/ui/components/forms/field/index'
export * from '@thestralui/ui/components/forms/form/index'
export * from '@thestralui/ui/components/layout/group/index'
export * from '../setup/media/index'
export * from '../setup/components/index'
export * from '@thestralui/ui/components/media/image/index'
export * from '@thestralui/ui/components/forms/input/index'
// Registry Input skins share the field's editor context with the installed Field.
export { useFieldEditor } from '@thestralui/ui/components/forms/input/field-editor'
export {
  AdornedInput,
  type InputAdornments,
} from '@thestralui/ui/components/forms/input/input-adornments'
export * from '@thestralui/ui/components/typography/label/index'
export * from '@thestralui/ui/components/data-display/list-item/index'
export * from '@thestralui/ui/components/overlays/menu/index'
export * from '@thestralui/ui/components/overlays/menu/context-menu'
export * from '@thestralui/ui/components/overlays/menu/create-menu'
export * from '@thestralui/ui/components/overlays/popover/index'
export * from '../setup/behaviors/popper/index'
export * from '../setup/behaviors/portal/index'
export * from '@thestralui/ui/components/feedback/progress/index'
export * from '@thestralui/ui/components/forms/radio-group/index'
export * from '@thestralui/ui/components/layout/scroll-view/index'
export * from '@thestralui/ui/components/forms/select/index'
export * from '@thestralui/ui/components/layout/separator/index'
export * from '@thestralui/ui/components/layout/shapes/index'
export * from '@thestralui/ui/components/overlays/sheet/index'
export * from '@thestralui/ui/components/forms/slider/index'
export * from '@thestralui/ui/components/feedback/spinner/index'
export * from '@thestralui/ui/components/layout/stack/index'
export * from '@thestralui/ui/components/forms/switch/index'
export * from '@thestralui/ui/components/navigation/tabs/index'
export * from '@thestralui/ui/components/typography/text/index'
export * from '@thestralui/ui/styling/theme/index'
export * from '@thestralui/ui/components/overlays/toast/index'
export { requestNotificationPermission } from '../setup/platform-bindings'
export * from '@thestralui/ui/components/actions/toggle-group/index'
export * from '@thestralui/ui/components/overlays/tooltip/index'
export * from '@thestralui/ui/hooks/use-controllable-state/index'
export * from '@thestralui/ui/hooks/use-debounce/index'
export * from '../setup/hooks/use-force-update'
export * from '@thestralui/ui/hooks/element/index'
export * from '../setup/getWebElement'
export * from '@thestralui/ui/hooks/use-window-dimensions/index'
export * from '@thestralui/ui/components/typography/visually-hidden/index'

// Category-qualified tokens disambiguate names shared by multiple scales.
type TokenGroups = import('./styling').Tokens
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
} from './styling'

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
  // from thestralui/text above.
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
} from './styling'

export * from './hooks'
export * from '@thestralui/ui/components/typography/text/body-text-provider'
export * from '@thestralui/ui/components/surfaces/card/surface'
export * from '@thestralui/ui/components/label-truncation'
export { ControlSymbol } from '@thestralui/ui/components/media/icon/control-symbol'
export * from '../setup/behaviors/collection/index'
export * from '@thestralui/ui/behaviors/layering/Dismissable'
export * from '../setup/behaviors/focus-guard/index'
export * from '../setup/behaviors/focus-scope/index'
export * from '../setup/behaviors/focusable/index'
export { RemoveScroll } from '../setup/behaviors/remove-scroll/index'
export * from '../setup/behaviors/roving-focus/index'
export * from '../setup/behaviors/z-index-stack/index'
export * from '@thestralui/ui/components/navigation/tabs/tabs.headless'
export {
  useSwitch,
  type SwitchState,
} from '@thestralui/ui/components/forms/switch/switch.headless'
export {
  useCheckbox,
  isIndeterminate,
  type CheckboxExtraProps,
} from '@thestralui/ui/components/forms/checkbox/checkbox.headless'
export {
  useRadioGroup,
  useRadioGroupItem,
  useRadioGroupItemIndicator,
  type RadioGroupContextValue,
  type RadioGroupItemContextValue,
} from '@thestralui/ui/components/forms/radio-group/radio-group.headless'
