import './setup'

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
export {
  Glass,
  type GlassExtraProps,
  type GlassGroupExtraProps,
  type GlassGroupProps,
  type GlassProps,
} from '@thestralui/glass'
export { GlassButton, type GlassButtonProps } from '@thestralui/glass/action'
export * from '@thestralui/group'
export * from '@thestralui/react-native-media-driver'
export * from '@thestralui/helpers-thestralui'
export * from '@thestralui/image'
export * from '@thestralui/sheet/keyboard-avoiding-view'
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

// styled default components — the unstyled @thestralui/ui primitives + the default
// v2-look skins (see ./components). These explicitly shadow the unstyled
// Button/Select/Sheet re-exported above from @thestralui/{button,select,sheet}, so
// `import { Button } from 'thestralui'` is styled (v2-compatible). The unstyled
// primitives remain available via `thestralui/unstyled` (= @thestralui/ui). Each skin
// file is the single definition the shadcn registry item is generated from.
export {
  Button,
  ButtonFrame,
  ButtonIcon,
  ButtonText,
  type ButtonProps,
  type ButtonSize,
} from './components/Button'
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
} from './components/Select'
export {
  Sheet,
  SheetBackground,
  SheetContainer,
  SheetControlled,
  SheetHandle,
  SheetOverlay,
  SheetRoot,
  SheetScrollView,
} from './components/Sheet'
export {
  Input,
  type InputProps,
  type InputSize,
  TextArea,
  type TextAreaProps,
} from './components/Input'
export {
  ToggleGroup,
  type ToggleGroupItemProps,
  type ToggleGroupSize,
} from './components/ToggleGroup'
export { Accordion } from './components/Accordion'
export {
  AlertDialog,
  AlertDialogContent,
  AlertDialogOverlay,
} from './components/AlertDialog'
export { Dialog, DialogContent, DialogOverlay } from './components/Dialog'
export { Popover, PopoverArrow, PopoverContent } from './components/Popover'
export {
  Slider,
  SliderActive,
  type SliderSize,
  SliderThumb,
  SliderTrack,
} from './components/Slider'
export {
  Switch,
  SwitchFrame,
  type SwitchSize,
  SwitchThumb,
  SwitchThumbFrame,
} from './components/Switch'
export {
  Checkbox,
  CheckboxFrame,
  CheckboxIndicator,
  type CheckboxSize,
} from './components/Checkbox'
export {
  RadioGroup,
  RadioGroupFrame,
  RadioGroupIndicator,
  RadioGroupItem,
  type RadioGroupSize,
} from './components/RadioGroup'
export {
  Tabs,
  TabsContent,
  TabsFrame,
  TabsList,
  type TabsSize,
  TabsTab,
} from './components/Tabs'
export { ListItem, type ListItemProps, type ListItemSize } from './components/ListItem'
export {
  Card,
  CardFrame,
  CardHeader,
  CardFooter,
  type CardProps,
  type CardSize,
} from './components/Card'
export { Progress, ProgressIndicator, type ProgressProps } from './components/Progress'
export { Label, type LabelProps } from './components/Label'
export { Separator, type SeparatorProps } from './components/Separator'
// styled Toast skin — shadows the unstyled @thestralui/toast composable Toast /
// toast re-exported above, so `import { Toast, toast } from 'thestralui'` is the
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
} from './components/Toast'
// Surface — the copied panel/well/toolbar fixture (YStack + level variant +
// facets), plus the raw facet set for skins/user code that want to compose the
// same chrome. See ./components/Surface + ./components/facets.
export { Surface, type SurfaceProps } from './components/Surface'
export { facets } from './components/facets'

export * from './createThestralUI'
export { ThemeUpdate, type ThemeUpdateProps } from './theme-update'

export * from './viewTypes'
export * from './views/ThestralUIProvider'

export * from './views/Anchor'
export * from './views/EnsureFlexed'
export * from './views/Fieldset'
export * from '@thestralui/input'
export * from '@thestralui/spinner'
export * from './views/Text'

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
} from '@thestralui/core'
