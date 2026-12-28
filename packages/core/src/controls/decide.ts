// Stable host keys are resolved by the platform after the control is chosen.
export type ControlHost =
  | 'activityIndicator'
  | 'alert'
  | 'cardInteraction'
  | 'commandScope'
  | 'controlGroup'
  | 'disclosure'
  | 'formSheet'
  | 'glass'
  | 'glassButton'
  | 'glassGroup'
  | 'linking'
  | 'livePhoto'
  | 'map'
  | 'material'
  | 'materialAction'
  | 'materialBackdrop'
  | 'materialCard'
  | 'materialCardSurface'
  | 'materialChart'
  | 'materialDialog'
  | 'materialDialogMethod'
  | 'materialDivider'
  | 'materialFocusRegion'
  | 'materialGaugeTrack'
  | 'materialGradient'
  | 'materialGroup'
  | 'materialInput'
  | 'materialLabel'
  | 'materialListItem'
  | 'materialMap'
  | 'materialMenu'
  | 'materialNavigation'
  | 'materialPageControl'
  | 'materialPageTabs'
  | 'materialPhoto'
  | 'materialPortalRelay'
  | 'materialPresentationWindow'
  | 'materialProgress'
  | 'materialReaderGroup'
  | 'materialSectionViewport'
  | 'materialSelectableText'
  | 'materialServiceButton'
  | 'materialShape'
  | 'materialSheetBackdrop'
  | 'materialSheetFrame'
  | 'materialSurface'
  | 'materialSymbol'
  | 'materialTabs'
  | 'materialTextField'
  | 'materialToast'
  | 'materialTooltip'
  | 'modal'
  | 'nativeAlert'
  | 'nativeContextMenu'
  | 'nativeMenu'
  | 'navigationAccessory'
  | 'navigationButton'
  | 'navigationPortrait'
  | 'navigationScroll'
  | 'navigationSearch'
  | 'navigationSidebar'
  | 'navigationTitle'
  | 'pageIndicator'
  | 'presentation'
  | 'presentationContent'
  | 'refreshControl'
  | 'scroll'
  | 'serviceButton'
  | 'swipeAction'
  | 'switch'
  | 'systemChart'
  | 'systemDivider'
  | 'systemEmpty'
  | 'systemGaugeTrack'
  | 'systemInput'
  | 'systemLabel'
  | 'systemListItem'
  | 'systemMenu'
  | 'systemPortalRelay'
  | 'systemProgress'
  | 'systemShape'
  | 'systemSymbol'
  | 'systemTextPlaceholder'
  | 'textInput'
  | 'toast'
  | 'tooltip'
  | 'view'
  | 'webView'
  | 'windowTint'

type CapabilityFlags = Readonly<{
  version: number
  isPad?: boolean
  liquidGlassActive: boolean
  alert: boolean
  dialog: boolean
  divider: boolean
  touchTooltips: boolean
  portalRelay: boolean
}>
type System = { readonly kind: 'system'; readonly host: ControlHost }
type Drawn = {
  readonly kind: 'drawn'
  readonly host: ControlHost
  readonly reason: string
}
type Unavailable = { readonly kind: 'unavailable'; readonly reason: string }
export type MobileDecision = System | Drawn | Unavailable
export type MobileRule = MobileDecision | ((flags: CapabilityFlags) => MobileDecision)
type Web = { readonly kind: 'web' }
type ControlRule = {
  readonly ios: MobileRule
  readonly android: MobileRule
  readonly web: Web
}
const web: Web = { kind: 'web' }
const system = (host: ControlHost): System => ({ kind: 'system', host })
const drawn = ({ host }: System, reason: string): Drawn => ({
  kind: 'drawn',
  host,
  reason,
})
const unavailable = (reason: string): Unavailable => ({ kind: 'unavailable', reason })
const input = { ios: system('systemInput'), android: system('materialInput'), web }
const button = {
  ios: system('glassButton'),
  android: system('materialAction'),
  web,
}
const menu = {
  ios: system('systemMenu'),
  android: system('materialMenu'),
  web,
}
const dialog = {
  ios: system('presentation'),
  android: system('material'),
  web,
}
const navigation = (host: ControlHost) => ({
  ios: system(host),
  android: system('materialNavigation'),
  web,
})
const disclosure = {
  ios: system('disclosure'),
  android: drawn(system('materialListItem'), 'Android has no system disclosure row.'),
  web,
}
const noColorPicker = drawn(
  input.android,
  'Android has no system color well or color picker.'
)
const glassSurface = drawn(
  system('materialCardSurface'),
  'Android has no Liquid Glass. Use elevated or filled Material cards.'
)
const symbols = {
  ios: system('systemSymbol'),
  android: system('materialSymbol'),
  web,
}

// Every exception is a specific platform host. Missing registration never changes
// the choice. 'unavailable' is reserved for non-visual platform integrations.
export type NativeControl =
  | 'Glass'
  | 'GlassGroup'
  | 'GlassBackdrop'
  | 'GlassButton'
  | 'Button'
  | 'SystemFilterChip'
  | 'PullDownButton'
  | 'PopUpButton'
  | 'Menu'
  | 'ContextMenuRoot'
  | 'ContextMenu'
  | 'EditMenu'
  | 'SelectableText'
  | 'Alert'
  | 'AlertTextField'
  | 'ActionSheet'
  | 'ShareSheet'
  | 'NavigationBar'
  | 'NavigationLargeTitle'
  | 'NavigationSearchField'
  | 'NavigationToolbar'
  | 'NavigationTabs'
  | 'NavigationHeaderCircle'
  | 'NavigationAccessoryButton'
  | 'NavigationPortrait'
  | 'NavigationSidebar'
  | 'NavigationSplitView'
  | 'Sheet'
  | 'SheetFrame'
  | 'SheetBackdrop'
  | 'Popover'
  | 'SystemToggle'
  | 'SystemSlider'
  | 'SystemStepper'
  | 'SystemSegmentedControl'
  | 'SystemPicker'
  | 'SystemDatePicker'
  | 'SystemColorWell'
  | 'SystemColorPicker'
  | 'SystemTextField'
  | 'PageIndicator'
  | 'PageAdjustment'
  | 'Gauge'
  | 'GaugeGroup'
  | 'Chart'
  | 'WebView'
  | 'SystemSymbol'
  | 'ControlSymbol'
  | 'SwipeActionRow'
  | 'CardInteraction'
  | 'CommandScope'
  | 'ScrollFocusRegion'
  | 'SectionScrollView'
  | 'ReaderRevealGroup'
  | 'SystemWindowTint'
  | 'SystemServiceButton'
  | 'Map'
  | 'LivePhoto'
  | 'Select'
  | 'Slider'
  | 'SliderRange'
  | 'ControlGroup'
  | 'ToggleGroup'
  | 'ToggleGroupMultiple'
  | 'Switch'
  | 'Spinner'
  | 'Input'
  | 'TextArea'
  | 'AlertDialog'
  | 'Toast'
  | 'PullToRefresh'
  | 'Checkbox'
  | 'RadioGroup'
  | 'Progress'
  | 'Accordion'
  | 'Collapsible'
  | 'Empty'
  | 'Gradient'
  | 'Shape'
  | 'TextPlaceholder'
  | 'Separator'
  | 'Card'
  | 'Tabs'
  | 'ListItem'
  | 'Tooltip'
  | 'Breadcrumbs'
  | 'SystemLabel'
  | 'Dialog'
  | 'Anchor'
  | 'Portal'
  | 'PresentationPortal'
export const controlDecisions: Readonly<Record<NativeControl, ControlRule>> = {
  // Compatibility mode uses the same iOS 26 API. UIKit resolves the design.
  Glass: {
    ios: ({ version }) => (version >= 26 ? system('glass') : system('materialSurface')),
    android: glassSurface,
    web,
  },
  GlassGroup: {
    ios: ({ version }) =>
      version >= 26 ? system('glassGroup') : system('materialGroup'),
    android: drawn(system('view'), 'Material surfaces have no merged glass group.'),
    web,
  },
  GlassBackdrop: {
    ios: system('view'),
    android: drawn(
      system('materialBackdrop'),
      'Android has no Liquid Glass backdrop. Use a Material surface.'
    ),
    web,
  },
  GlassButton: {
    ...button,
    android: drawn(
      system('materialAction'),
      'Android has no glass button. Use MaterialButton.'
    ),
  },
  Button: button,
  SystemFilterChip: button,
  PullDownButton: button,
  PopUpButton: button,
  Menu: {
    ios: system('nativeMenu'),
    android: system('nativeMenu'),
    web,
  },
  ContextMenuRoot: {
    ios: system('nativeContextMenu'),
    android: system('nativeContextMenu'),
    web,
  },
  ContextMenu: menu,
  EditMenu: menu,
  SelectableText: {
    ios: system('textInput'),
    android: system('materialSelectableText'),
    web,
  },
  Alert: dialog,
  AlertTextField: dialog,
  ActionSheet: dialog,
  ShareSheet: dialog,
  NavigationBar: navigation('navigationTitle'),
  NavigationLargeTitle: navigation('navigationTitle'),
  NavigationSearchField: navigation('navigationSearch'),
  NavigationToolbar: navigation('navigationSearch'),
  NavigationTabs: navigation('navigationScroll'),
  NavigationHeaderCircle: navigation('navigationButton'),
  NavigationAccessoryButton: {
    ...navigation('navigationAccessory'),
    ios: ({ liquidGlassActive }) =>
      liquidGlassActive
        ? navigation('navigationAccessory').ios
        : unavailable('The older UITabBar has no bottom accessory slot.'),
  },
  NavigationPortrait: navigation('navigationPortrait'),
  NavigationSidebar: navigation('navigationSidebar'),
  NavigationSplitView: navigation('navigationScroll'),
  SheetFrame: {
    ios: system('presentationContent'),
    android: system('materialSheetFrame'),
    web,
  },
  SheetBackdrop: {
    ios: system('presentationContent'),
    android: system('materialSheetBackdrop'),
    web,
  },
  Sheet: {
    ios: system('presentationContent'),
    android: system('formSheet'),
    web,
  },
  Popover: {
    ios: system('presentationContent'),
    android: system('materialDialog'),
    web,
  },
  SystemToggle: input,
  SystemSlider: input,
  SystemStepper: input,
  SystemSegmentedControl: input,
  SystemPicker: input,
  SystemDatePicker: input,
  SystemColorWell: { ios: input.ios, android: noColorPicker, web },
  SystemColorPicker: { ios: input.ios, android: noColorPicker, web },
  SystemTextField: { ios: input.ios, android: system('materialTextField'), web },
  PageIndicator: {
    ios: system('pageIndicator'),
    android: system('materialPageTabs'),
    web,
  },
  PageAdjustment: {
    ios: system('pageIndicator'),
    android: system('materialPageControl'),
    web,
  },
  Gauge: { ios: system('systemGaugeTrack'), android: system('materialGaugeTrack'), web },
  GaugeGroup: { ios: system('systemGaugeTrack'), android: system('view'), web },
  Chart: {
    ios: system('systemChart'),
    android: drawn(
      system('materialChart'),
      'Android has no stock chart. Use a Material Canvas chart.'
    ),
    web,
  },
  WebView: {
    ios: system('webView'),
    android: system('webView'),
    web,
  },
  SystemSymbol: symbols,
  ControlSymbol: symbols,
  SwipeActionRow: {
    ios: system('swipeAction'),
    android: drawn(
      system('swipeAction'),
      'Android has no standard swipe action reveal. Use Material action affordances.'
    ),
    web,
  },
  CardInteraction: {
    ios: system('cardInteraction'),
    android: system('cardInteraction'),
    web,
  },
  CommandScope: {
    ios: system('commandScope'),
    android: system('commandScope'),
    web,
  },
  ScrollFocusRegion: { ios: system('view'), android: system('materialFocusRegion'), web },
  SectionScrollView: {
    ios: system('scroll'),
    android: system('materialSectionViewport'),
    web,
  },
  ReaderRevealGroup: {
    ios: unavailable('Grouped TalkBack scrolling applies only to Android.'),
    android: system('materialReaderGroup'),
    web,
  },
  SystemWindowTint: {
    ios: system('windowTint'),
    android: unavailable('Android has no UIWindow tint.'),
    web,
  },
  SystemServiceButton: {
    ios: system('serviceButton'),
    android: drawn(
      system('materialServiceButton'),
      'Apple Pay, Wallet and Apple ID buttons require Apple frameworks.'
    ),
    web,
  },
  Map: {
    ios: system('map'),
    android: drawn(system('materialMap'), 'No native Maps SDK is linked in this build.'),
    web,
  },
  LivePhoto: {
    ios: system('livePhoto'),
    android: drawn(system('materialPhoto'), 'Android has no paired Live Photo viewer.'),
    web,
  },
  Select: input,
  Slider: input,
  SliderRange: {
    ios: drawn(system('view'), 'UIKit has no multi-thumb slider.'),
    android: input.android,
    web,
  },
  ControlGroup: {
    ios: system('controlGroup'),
    android: unavailable('Android groups use their native child buttons.'),
    web,
  },
  ToggleGroup: input,
  ToggleGroupMultiple: {
    ios: drawn(system('view'), 'UIKit has no multi-select segmented control.'),
    android: input.android,
    web,
  },
  Switch: { ios: system('switch'), android: input.android, web },
  Spinner: {
    ios: system('activityIndicator'),
    android: system('activityIndicator'),
    web,
  },
  TextArea: { ios: system('textInput'), android: system('textInput'), web },
  Input: { ios: input.ios, android: system('materialTextField'), web },
  AlertDialog: {
    ios: ({ alert }) => (alert ? system('nativeAlert') : system('alert')),
    android: ({ dialog }) => (dialog ? system('materialDialogMethod') : system('alert')),
    web,
  },
  Toast: {
    ios: drawn(system('toast'), 'UIKit has no transient toast control.'),
    android: system('materialToast'),
    web,
  },
  Checkbox: {
    ios: drawn(input.ios, 'UIKit has no checkbox.'),
    android: input.android,
    web,
  },
  RadioGroup: {
    ios: drawn(input.ios, 'UIKit has no radio button.'),
    android: input.android,
    web,
  },
  Accordion: disclosure,
  Collapsible: disclosure,
  ListItem: {
    ios: system('systemListItem'),
    android: system('materialListItem'),
    web,
  },
  Empty: {
    ios: system('systemEmpty'),
    android: unavailable('Android has no system empty state.'),
    web,
  },
  Gradient: {
    ios: system('view'),
    android: system('materialGradient'),
    web,
  },
  Shape: {
    ios: system('systemShape'),
    android: system('materialShape'),
    web,
  },
  TextPlaceholder: {
    ios: system('systemTextPlaceholder'),
    android: unavailable('Android has no system text redaction.'),
    web,
  },
  Separator: {
    ios: ({ divider }) => (divider ? system('systemDivider') : system('view')),
    android: system('materialDivider'),
    web,
  },
  Card: {
    // Use the inset-grouped section appearance for the drawn UIKit fallback.
    ios: drawn(system('view'), 'UIKit has no card control.'),
    android: system('materialCard'),
    web,
  },
  Tabs: { ios: input.ios, android: system('materialTabs'), web },
  Breadcrumbs: button,
  SystemLabel: {
    ios: system('systemLabel'),
    android: system('materialLabel'),
    web,
  },
  Progress: {
    ios: system('systemProgress'),
    android: system('materialProgress'),
    web,
  },
  Dialog: {
    ios: system('presentationContent'),
    android: system('materialDialog'),
    web,
  },
  Tooltip: {
    ios: (flags) => {
      if (flags.isPad !== false) return system('tooltip')
      return flags.touchTooltips
        ? drawn(system('tooltip'), 'UIKit has no touch tooltip on iPhone.')
        : unavailable('This iPhone build only supports an accessibility hint.')
    },
    android: system('materialTooltip'),
    web,
  },
  Anchor: { ios: system('linking'), android: system('linking'), web },
  Portal: {
    ios: ({ portalRelay }) =>
      portalRelay
        ? system('systemPortalRelay')
        : drawn(
            system('view'),
            'iOS renders portal content inside the existing host window.'
          ),
    android: ({ portalRelay }) =>
      portalRelay ? system('materialPortalRelay') : system('modal'),
    web,
  },
  PresentationPortal: {
    ios: system('presentationContent'),
    android: system('materialPresentationWindow'),
    web,
  },
  PullToRefresh: {
    ios: system('refreshControl'),
    android: system('refreshControl'),
    web,
  },
}

export function acceptsDrawnControl(
  entry: { readonly kind: string; readonly reason?: string },
  reason: string
): boolean {
  return entry.kind === 'web' || (entry.kind === 'drawn' && entry.reason === reason)
}
