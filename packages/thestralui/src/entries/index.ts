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
export {
  Glass,
  type GlassExtraProps,
  type GlassGroupExtraProps,
  type GlassGroupProps,
  type GlassProps,
} from '@thestralui/ui/components/surfaces/glass/entries/index'
export {
  GlassButton,
  type GlassButtonProps,
} from '@thestralui/ui/components/surfaces/glass/entries/actions'
export * from '@thestralui/ui/components/layout/group/index'
export * from '../setup/media/index'
export * from '../setup/components/index'
export * from '@thestralui/ui/components/media/image/index'
export * from '@thestralui/ui/components/overlays/sheet/keyboard'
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

// styled default components — the unstyled @thestralui/ui primitives + the default
// v2-look skins (see ./components). These explicitly shadow the unstyled
// Button/Select/Sheet re-exported above from @thestralui/{button,select,sheet}, so
// `import { Button } from './index'` is styled (v2-compatible). The unstyled
// primitives remain available via `thestralui/unstyled` (= @thestralui/ui). Each skin
// file is the single definition the shadcn registry item is generated from.
export {
  Button,
  ButtonFrame,
  ButtonIcon,
  ButtonText,
  type ButtonProps,
  type ButtonSize,
} from '@thestralui/ui/components/actions/button/button.skin'
export {
  Select,
  SelectGroup,
  SelectIcon,
  SelectIndicator,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectRoot,
  type SelectRootProps,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  selectParts,
  type SelectSize,
} from '@thestralui/ui/components/forms/select/select.skin'
export {
  Sheet,
  SheetBackground,
  SheetContainer,
  SheetControlled,
  SheetHandle,
  SheetOverlay,
  SheetRoot,
  SheetScrollView,
} from '@thestralui/ui/components/overlays/sheet/sheet.skin'
export {
  Input,
  type InputProps,
  type InputSize,
  TextArea,
  type TextAreaProps,
} from '@thestralui/ui/components/forms/input/input.skin'
export {
  ToggleGroup,
  type ToggleGroupItemProps,
  type ToggleGroupSize,
} from '@thestralui/ui/components/actions/toggle-group/toggle-group.skin'
export { Accordion } from '@thestralui/ui/components/data-display/accordion/accordion.skin'
export {
  AlertDialog,
  AlertDialogContent,
  AlertDialogOverlay,
} from '@thestralui/ui/components/overlays/alert-dialog/alert-dialog.skin'
export {
  Dialog,
  DialogContent,
  DialogOverlay,
} from '@thestralui/ui/components/overlays/dialog/dialog.skin'
export {
  Popover,
  PopoverArrow,
  PopoverContent,
} from '@thestralui/ui/components/overlays/popover/popover.skin'
export {
  Slider,
  SliderActive,
  type SliderSize,
  SliderThumb,
  SliderTrack,
} from '@thestralui/ui/components/forms/slider/slider.skin'
export {
  Switch,
  SwitchFrame,
  type SwitchSize,
  SwitchThumb,
  SwitchThumbFrame,
} from '@thestralui/ui/components/forms/switch/switch.skin'
export {
  Checkbox,
  CheckboxFrame,
  CheckboxIndicator,
  type CheckboxSize,
} from '@thestralui/ui/components/forms/checkbox/checkbox.skin'
export {
  RadioGroup,
  RadioGroupFrame,
  RadioGroupIndicator,
  RadioGroupItem,
  type RadioGroupSize,
} from '@thestralui/ui/components/forms/radio-group/radio-group.skin'
export {
  Tabs,
  TabsContent,
  TabsFrame,
  TabsList,
  type TabsSize,
  TabsTab,
} from '@thestralui/ui/components/navigation/tabs/tabs.skin'
export {
  ListItem,
  type ListItemProps,
  type ListItemSize,
} from '@thestralui/ui/components/data-display/list-item/list-item.skin'
export {
  Card,
  CardFrame,
  CardHeader,
  CardFooter,
  type CardProps,
  type CardSize,
} from '@thestralui/ui/components/surfaces/card/card.skin'
export {
  Progress,
  ProgressIndicator,
  type ProgressProps,
} from '@thestralui/ui/components/feedback/progress/progress.skin'
export {
  Label,
  type LabelProps,
} from '@thestralui/ui/components/typography/label/label.skin'
export {
  Separator,
  type SeparatorProps,
} from '@thestralui/ui/components/layout/separator/separator.skin'
// styled Toast skin — shadows the unstyled thestralui/toast composable Toast /
// toast re-exported above, so `import { Toast, toast } from './index'` is the
// styled toast. Also surfaced at the thestralui/toast subpath.
export {
  Toast,
  ToastItem,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
  toast,
  useToastItem,
  useToasts,
  type ExternalToast,
  type ToastPosition,
  type ToastT,
} from '@thestralui/ui/components/overlays/toast/toast.skin'
// Surface — the copied panel/well/toolbar fixture (YStack + level variant +
// facets), plus the raw facet set for skins/user code that want to compose the
// same chrome. See ./components/Surface + ./components/facets.
export {
  Surface,
  type SurfaceProps,
} from '@thestralui/ui/components/surfaces/surface/surface.skin'
export { facets } from '@thestralui/ui/components/surfaces/surface/facets.skin'

export * from '../setup/validate-config'
export { ThemeUpdate, type ThemeUpdateProps } from './theme-update'
export { withThemeScheme } from '@thestralui/core/theme/scheme'

export * from './viewTypes'
export * from '@thestralui/ui/components/provider'

export * from '@thestralui/ui/components/navigation/anchor/anchor.parts'
export * from '@thestralui/ui/components/layout/ensure-flexed/ensure-flexed.parts'
export * from '@thestralui/ui/components/forms/fieldset/fieldset.parts'
export * from '@thestralui/ui/components/forms/input/index'
export * from '@thestralui/ui/components/feedback/spinner/index'
export * from '@thestralui/ui/components/typography/text/text.skin'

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
  MessageCatalog,
  NativeStyleEngine,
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
  StylePiece,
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
  MessageProvider,
  // components
  Theme,
  View,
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
  // the recommended DOM frontend: `html.*` is an ordinary ThestralUI component
  // here, unlike the demoted standalone `thestralui/dom` entry
  html,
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
  setNativeStyleEngine,
  splitStyleProps,
  style,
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
  useHighContrast,
  useIsTouchDevice,
  useIsomorphicLayoutEffect,
  useMedia,
  useStyle,
  useConfiguration,
  useTheme,
  useThemeName,
  variableToString,
  withStaticProperties,
} from './styling'
export * from '@thestralui/ui/components/index'
