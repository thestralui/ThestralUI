import { readPlatform } from './readPlatform'

export type ControlPlatform = 'ios' | 'android' | 'web'
export type ControlCapabilities = Readonly<{
  platform: ControlPlatform
  version: number
  isPad?: boolean
  liquidGlassActive: boolean
  modules: Readonly<Record<string, any>>
}>

const registered = [
  'ThestralGlass',
  'ExpoUI',
  'ExpoGlassEffect',
  'ExpoBlur',
  'ThestralMaterial',
  'ThestralMaterialControls',
  'ThestralPresentation',
  'ThestralInteraction',
  'ThestralPlaces',
  'ThestralChart',
  'ThestralAppearance',
  'ThestralComponents',
  'ThestralBehaviours',
  'ThestralWebView',
  'ThestralNavigationTypography',
] as const

// Expo's module registry is a host object. Snapshot the known keys individually,
// including non-enumerable entries, once the native runtime has initialized.
export function controlCapabilities(
  platform: ControlPlatform,
  osVersion: number | string,
  registry: Record<string, any> = {},
  isPad?: boolean
): ControlCapabilities {
  const version = Number.parseFloat(String(osVersion)) || 0
  const modules: Record<string, any> = Object.create(null)
  // Burnt remains an optional peer. Snapshot its event emitter when linked
  // without requiring it at startup in applications that do not use Toast.
  for (const name of [...registered, 'Burnt']) {
    const host = registry[name]
    if (host != null) modules[name] = host
  }
  return Object.freeze({
    platform,
    version,
    modules: Object.freeze(modules),
    isPad,
    liquidGlassActive:
      platform === 'ios' &&
      version >= 26 &&
      modules.ThestralGlass?.liquidGlassActive === true,
  })
}

// The core bundle and an external package can load different copies of this
// module. They must agree on one immutable snapshot and one set of diagnostics.
const runtimeKey = Symbol.for('@thestralui/native-controls/runtime/1')
type Runtime = {
  capabilities: ControlCapabilities
  viewExists?: (module: string, view: string) => boolean
  reported: Set<string>
  failure?: Error
  listeners: Set<(failure: Error) => void>
}
const host = globalThis as typeof globalThis & {
  [runtimeKey]?: WeakMap<object, Runtime>
  expo?: {
    modules?: Record<string, unknown>
    getViewConfig?: (module: string, view: string) => unknown
  }
}
let startup: Runtime | undefined
let unlinked: Runtime | undefined
function runtime(): Runtime {
  if (startup) return startup
  // A DOM renderer has no native view managers, even when an Expo web
  // adapter is present. Explicit capabilities still support platform previews.
  if (process.env.THESTRALUI_TARGET === 'web') {
    return (startup = {
      capabilities: Object.freeze({
        platform: 'web',
        version: 0,
        liquidGlassActive: false,
        modules: Object.freeze(Object.create(null)),
      }),
      reported: new Set(),
      listeners: new Set(),
    })
  }
  const runtimes = (host[runtimeKey] ??= new WeakMap<object, Runtime>())
  const registry = host.expo?.modules
  // Media listeners can run while Expo is still installing. Keep diagnostics
  // for an unlinked host, but only pin a snapshot to a real registry.
  if (!registry && unlinked) return unlinked
  const existing = registry && runtimes.get(registry)
  if (existing) return (startup = existing)
  const { platform, version, isPad } = readPlatform()
  const getViewConfig = host.expo?.getViewConfig?.bind(host.expo)
  const views = new Map<string, boolean>()
  const state: Runtime = {
    capabilities: controlCapabilities(platform, version, registry, isPad),
    // Expo's view-manager loader can return a wrapper even when the view is
    // absent from a linked module. Check the native registration once per view.
    viewExists: getViewConfig
      ? (module, view) => {
          const key = module + '.' + view
          if (!views.has(key)) views.set(key, getViewConfig(module, view) != null)
          return views.get(key)!
        }
      : undefined,
    reported: unlinked?.reported ?? new Set(),
    listeners: unlinked?.listeners ?? new Set(),
  }
  if (!registry) return (unlinked = state)
  runtimes.set(registry, state)
  return (startup = state)
}
export function getNativeCapabilities(): ControlCapabilities {
  return runtime().capabilities
}

/** A host application can route startup and later control failures to its error boundary. */
export function onNativeControlFailure(listener: (failure: Error) => void): () => void {
  const state = runtime()
  state.listeners.add(listener)
  if (state.failure) listener(state.failure)
  return () => {
    state.listeners.delete(listener)
  }
}

type NativeImplementation = {
  readonly kind: 'native'
  readonly module:
    | (typeof registered)[number]
    | 'react-native'
    | 'react-native-screens'
    | 'Burnt'
    | 'NativeMenuAdapter'
  readonly view?: string
  readonly method?: string
}
type Unavailable = { readonly kind: 'unavailable'; readonly reason: string }
type DrawnImplementation = Omit<NativeImplementation, 'kind'> & {
  readonly kind: 'drawn'
  readonly reason: string
}
type Mobile = NativeImplementation | DrawnImplementation | Unavailable
type Web = { readonly kind: 'web' }
type PlatformEntry = Mobile | ((capabilities: ControlCapabilities) => Mobile)
type Table = {
  readonly ios: PlatformEntry
  readonly android: PlatformEntry
  readonly web: Web
}
const web: Web = { kind: 'web' }
const native = (
  module: NativeImplementation['module'],
  view?: string
): NativeImplementation => ({ kind: 'native', module, view })
const drawn = (host: NativeImplementation, reason: string): DrawnImplementation => ({
  ...host,
  kind: 'drawn',
  reason,
})
const unavailable = (reason: string): Unavailable => ({ kind: 'unavailable', reason })
const ios = (view: string) => native('ThestralGlass', view)
const material = (view: string) => native('ThestralMaterial', view)
const control = (view: string) => native('ThestralMaterialControls', view)
const rn = (view: string) => native('react-native', view)
const input = { ios: ios('SystemInputView'), android: material('MaterialInputView'), web }
const button = {
  ios: ios('GlassButtonView'),
  android: control('MaterialActionView'),
  web,
}
const menu = {
  ios: native('ThestralInteraction', 'InteractionMenuView'),
  android: control('MaterialInteractionView'),
  web,
}
const dialog = {
  ios: native('ThestralPresentation'),
  android: native('ThestralMaterial'),
  web,
}
const navigation = (view: string) => ({
  ios: native('ThestralNavigationTypography', view),
  android: control('MaterialNavigationView'),
  web,
})
const component = (view: string) => native('ThestralComponents', view)
const disclosure = {
  ios: component('SystemDisclosureView'),
  android: drawn(
    component('MaterialListItemView'),
    'Android has no system disclosure row.'
  ),
  web,
}
const behaviour = (view: string) => native('ThestralBehaviours', view)
const noColorPicker = drawn(
  input.android,
  'Android has no system color well or color picker.'
)
const glassSurface = drawn(
  control('MaterialSurfaceView'),
  'Android has no Liquid Glass. Use elevated or filled Material cards.'
)
const symbols = {
  ios: native('ThestralAppearance', 'SystemSymbolView'),
  android: control('MaterialSymbolView'),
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
export const controlImplementations: Readonly<Record<NativeControl, Table>> = {
  // Compatibility mode uses the same iOS 26 API. UIKit resolves the design.
  Glass: {
    ios: ({ version }) =>
      version >= 26 ? native('ExpoGlassEffect', 'GlassView') : ios('SystemMaterialView'),
    android: glassSurface,
    web,
  },
  GlassGroup: {
    ios: ({ version }) =>
      version >= 26
        ? native('ExpoGlassEffect', 'GlassContainer')
        : ios('SystemMaterialGroupView'),
    android: drawn(rn('View'), 'Material surfaces have no merged glass group.'),
    web,
  },
  GlassBackdrop: {
    ios: rn('View'),
    android: drawn(
      control('MaterialBackdropView'),
      'Android has no Liquid Glass backdrop. Use a Material surface.'
    ),
    web,
  },
  GlassButton: {
    ...button,
    android: drawn(
      control('MaterialActionView'),
      'Android has no glass button. Use MaterialButton.'
    ),
  },
  Button: button,
  SystemFilterChip: button,
  PullDownButton: button,
  PopUpButton: button,
  Menu: {
    ios: native('NativeMenuAdapter', 'Menu'),
    android: native('NativeMenuAdapter', 'Menu'),
    web,
  },
  ContextMenuRoot: {
    ios: native('NativeMenuAdapter', 'ContextMenu'),
    android: native('NativeMenuAdapter', 'ContextMenu'),
    web,
  },
  ContextMenu: menu,
  EditMenu: menu,
  SelectableText: {
    ios: rn('TextInput'),
    android: control('MaterialSelectableTextView'),
    web,
  },
  Alert: dialog,
  AlertTextField: dialog,
  ActionSheet: dialog,
  ShareSheet: dialog,
  NavigationBar: navigation('NavigationItemTitleView'),
  NavigationLargeTitle: navigation('NavigationItemTitleView'),
  NavigationSearchField: navigation('NavigationSearchFontView'),
  NavigationToolbar: navigation('NavigationSearchFontView'),
  NavigationTabs: navigation('NavigationScrollRegionView'),
  NavigationHeaderCircle: navigation('NavigationItemButtonView'),
  NavigationAccessoryButton: {
    ...navigation('NavigationAccessoryView'),
    ios: ({ liquidGlassActive }) =>
      liquidGlassActive
        ? navigation('NavigationAccessoryView').ios
        : unavailable('The older UITabBar has no bottom accessory slot.'),
  },
  NavigationPortrait: navigation('NavigationPortraitView'),
  NavigationSidebar: navigation('NavigationSidebarView'),
  NavigationSplitView: navigation('NavigationScrollRegionView'),
  SheetFrame: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: material('MaterialSheetFrame'),
    web,
  },
  SheetBackdrop: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: material('MaterialSheetBackdropAnchor'),
    web,
  },
  Sheet: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: native('react-native-screens', 'RNSFormSheetHost'),
    web,
  },
  Popover: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: control('MaterialDialogView'),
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
  SystemTextField: { ios: input.ios, android: material('MaterialTextFieldView'), web },
  PageIndicator: {
    ios: ios('PageIndicatorView'),
    android: material('MaterialPageTabs'),
    web,
  },
  PageAdjustment: {
    ios: ios('PageIndicatorView'),
    android: material('MaterialPageControl'),
    web,
  },
  Gauge: { ios: ios('GaugeTrackView'), android: material('GaugeTrackView'), web },
  GaugeGroup: { ios: ios('GaugeTrackView'), android: rn('View'), web },
  Chart: {
    ios: native('ThestralChart', 'SystemChartView'),
    android: drawn(
      native('ThestralChart', 'MaterialChartView'),
      'Android has no stock chart. Use a Material Canvas chart.'
    ),
    web,
  },
  WebView: {
    ios: native('ThestralWebView', 'DocumentWebView'),
    android: native('ThestralWebView', 'DocumentWebView'),
    web,
  },
  SystemSymbol: symbols,
  ControlSymbol: symbols,
  SwipeActionRow: {
    ios: behaviour('SwipeActionView'),
    android: drawn(
      behaviour('SwipeActionView'),
      'Android has no standard swipe action reveal. Use Material action affordances.'
    ),
    web,
  },
  CardInteraction: {
    ios: behaviour('CardInteractionView'),
    android: behaviour('CardInteractionView'),
    web,
  },
  CommandScope: {
    ios: behaviour('CommandScopeView'),
    android: behaviour('CommandScopeView'),
    web,
  },
  ScrollFocusRegion: { ios: rn('View'), android: material('MaterialFocusRegion'), web },
  SectionScrollView: {
    ios: rn('ScrollView'),
    android: material('MaterialSectionViewport'),
    web,
  },
  ReaderRevealGroup: {
    ios: unavailable('Grouped TalkBack scrolling applies only to Android.'),
    android: material('MaterialReaderGroup'),
    web,
  },
  SystemWindowTint: {
    ios: ios('SystemWindowTintView'),
    android: unavailable('Android has no UIWindow tint.'),
    web,
  },
  SystemServiceButton: {
    ios: native('ThestralPlaces', 'ServiceButtonView'),
    android: drawn(
      control('MaterialServiceButtonView'),
      'Apple Pay, Wallet and Apple ID buttons require Apple frameworks.'
    ),
    web,
  },
  Map: {
    ios: native('ThestralPlaces', 'PlaceMapView'),
    android: drawn(
      control('MaterialMapView'),
      'No native Maps SDK is linked in this build.'
    ),
    web,
  },
  LivePhoto: {
    ios: native('ThestralPlaces', 'PairedPhotoView'),
    android: drawn(
      control('MaterialPhotoView'),
      'Android has no paired Live Photo viewer.'
    ),
    web,
  },
  Select: input,
  Slider: input,
  SliderRange: {
    ios: drawn(rn('View'), 'UIKit has no multi-thumb slider.'),
    android: input.android,
    web,
  },
  ControlGroup: {
    ios: ios('SystemControlGroupView'),
    android: unavailable('Android groups use their native child buttons.'),
    web,
  },
  ToggleGroup: input,
  ToggleGroupMultiple: {
    ios: drawn(rn('View'), 'UIKit has no multi-select segmented control.'),
    android: input.android,
    web,
  },
  Switch: { ios: rn('Switch'), android: input.android, web },
  Spinner: { ios: rn('ActivityIndicator'), android: rn('ActivityIndicator'), web },
  TextArea: { ios: rn('TextInput'), android: rn('TextInput'), web },
  Input: { ios: input.ios, android: material('MaterialTextFieldView'), web },
  AlertDialog: {
    ios: ({ modules }) =>
      typeof modules.ThestralPresentation?.alert === 'function'
        ? { ...native('ThestralPresentation'), method: 'alert' }
        : rn('Alert'),
    android: ({ modules }) =>
      typeof modules.ThestralMaterial?.dialog === 'function'
        ? { ...native('ThestralMaterial'), method: 'dialog' }
        : rn('Alert'),
    web,
  },
  Toast: {
    ios: drawn(native('Burnt'), 'UIKit has no transient toast control.'),
    android: { ...native('ThestralMaterialControls'), method: 'showToast' },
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
    ios: component('SystemListItemView'),
    android: component('MaterialListItemView'),
    web,
  },
  Empty: {
    ios: component('SystemEmptyView'),
    android: unavailable('Android has no system empty state.'),
    web,
  },
  Gradient: {
    ios: rn('View'),
    android: component('MaterialGradientView'),
    web,
  },
  Shape: {
    ios: component('SystemShapeView'),
    android: component('MaterialShapeView'),
    web,
  },
  TextPlaceholder: {
    ios: component('SystemTextPlaceholderView'),
    android: unavailable('Android has no system text redaction.'),
    web,
  },
  Separator: {
    ios: ({ modules }) =>
      modules.ThestralComponents?.swiftDivider
        ? component('SystemDividerView')
        : rn('View'),
    android: component('MaterialDividerView'),
    web,
  },
  Card: {
    // Use the inset-grouped section appearance for the drawn UIKit fallback.
    ios: drawn(rn('View'), 'UIKit has no card control.'),
    android: component('MaterialCardHost'),
    web,
  },
  Tabs: { ios: input.ios, android: component('MaterialTabsView'), web },
  Breadcrumbs: button,
  SystemLabel: {
    ios: component('SystemLabelView'),
    android: control('MaterialLabelView'),
    web,
  },
  Progress: {
    ios: component('SystemProgressView'),
    android: component('MaterialProgressView'),
    web,
  },
  Dialog: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: control('MaterialDialogView'),
    web,
  },
  Tooltip: {
    ios: ({ isPad, modules }) => {
      if (isPad !== false) return ios('TooltipView')
      return modules.ThestralGlass?.touchTooltips === true
        ? drawn(ios('TooltipView'), 'UIKit has no touch tooltip on iPhone.')
        : unavailable('This iPhone build only supports an accessibility hint.')
    },
    android: control('MaterialTooltipView'),
    web,
  },
  Anchor: { ios: rn('Linking'), android: rn('Linking'), web },
  Portal: {
    ios: ({ modules }) =>
      modules.ThestralPresentation?.portalRelay
        ? native('ThestralPresentation', 'PortalRelayView')
        : drawn(
            rn('View'),
            'iOS renders portal content inside the existing host window.'
          ),
    android: ({ modules }) =>
      modules.ThestralMaterial?.portalRelay ? material('PortalRelayView') : rn('Modal'),
    web,
  },
  PresentationPortal: {
    ios: native('ThestralPresentation', 'PresentationContentView'),
    android: material('MaterialPresentationWindow'),
    web,
  },
  PullToRefresh: { ios: rn('RefreshControl'), android: rn('RefreshControl'), web },
}

export function resolveControl(
  name: NativeControl,
  capabilities: ControlCapabilities = getNativeCapabilities()
): Mobile | Web {
  const entry = controlImplementations[name][capabilities.platform]
  return typeof entry === 'function' ? entry(capabilities) : entry
}

export function nativeControlFailure(component: string, reason: string): void {
  reportFailure(component, reason)
}

function reportFailure(component: string, reason: string, view?: string) {
  const { platform } = getNativeCapabilities()
  const message = '[ThestralUI] ' + component + ' on ' + platform + ': ' + reason
  if (process.env.NODE_ENV !== 'production') throw new Error(message)
  // A shared view can leave several different controls blank. Name each one,
  // but keep one diagnostic for app-wide adapters and imperative bridges.
  const bridge = reason.match(/^Missing native module [^. ]+/)?.[0]
  const key = view ? message : (bridge ?? message)
  const state = runtime()
  if (!state.reported.has(key)) {
    state.reported.add(key)
    if (view && bridge) state.reported.add(bridge)
    const failure = new Error(message)
    state.failure ??= failure
    // A bridge may include application data in a rejection. Keep details
    // on the application-owned listener and out of production device logs.
    console.error('[ThestralUI] Native control failed. See onNativeControlFailure.')
    for (const listener of state.listeners) listener(failure)
  }
}

export function validateNativeControls(
  components: readonly NativeControl[] = Object.keys(
    controlImplementations
  ) as NativeControl[]
): boolean {
  if (process.env.THESTRALUI_TARGET === 'web') return true
  const { capabilities, viewExists } = runtime()
  let valid = true
  for (const name of components) {
    const entry = resolveControl(name, capabilities)
    if (
      entry.kind === 'unavailable' ||
      entry.kind === 'web' ||
      !registered.some((key) => key === entry.module)
    )
      continue
    const module = capabilities.modules[entry.module]
    let missing: string | undefined
    if (!module) missing = entry.module
    else if (entry.view && viewExists && !viewExists(entry.module, entry.view))
      missing = entry.module + '.' + entry.view
    else if (entry.method && typeof module[entry.method] !== 'function')
      missing = entry.module + '.' + entry.method
    if (missing) {
      valid = false
      reportFailure(
        name,
        'Missing native module ' + missing + '. Link it and rebuild the app.',
        entry.view
      )
    }
  }
  return valid
}
