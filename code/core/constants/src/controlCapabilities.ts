import {
  controlDecisions,
  type NativeControl,
  type ControlHost,
  type MobileRule,
  type MobileDecision,
} from './controlDecisions'
export type { NativeControl } from './controlDecisions'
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
const native = (
  module: NativeImplementation['module'],
  view?: string
): NativeImplementation => ({ kind: 'native', module, view })
const ios = (view: string) => native('ThestralGlass', view)
const material = (view: string) => native('ThestralMaterial', view)
const control = (view: string) => native('ThestralMaterialControls', view)
const rn = (view: string) => native('react-native', view)
const component = (view: string) => native('ThestralComponents', view)
const behaviour = (view: string) => native('ThestralBehaviours', view)

const hosts: Readonly<Record<ControlHost, NativeImplementation>> = {
  activityIndicator: rn('ActivityIndicator'),
  alert: rn('Alert'),
  cardInteraction: behaviour('CardInteractionView'),
  commandScope: behaviour('CommandScopeView'),
  controlGroup: ios('SystemControlGroupView'),
  disclosure: component('SystemDisclosureView'),
  formSheet: native('react-native-screens', 'RNSFormSheetHost'),
  glass: native('ExpoGlassEffect', 'GlassView'),
  glassButton: ios('GlassButtonView'),
  glassGroup: native('ExpoGlassEffect', 'GlassContainer'),
  linking: rn('Linking'),
  livePhoto: native('ThestralPlaces', 'PairedPhotoView'),
  map: native('ThestralPlaces', 'PlaceMapView'),
  material: native('ThestralMaterial'),
  materialAction: control('MaterialActionView'),
  materialBackdrop: control('MaterialBackdropView'),
  materialCard: component('MaterialCardHost'),
  materialCardSurface: control('MaterialSurfaceView'),
  materialChart: native('ThestralChart', 'MaterialChartView'),
  materialDialog: control('MaterialDialogView'),
  materialDialogMethod: { ...native('ThestralMaterial'), method: 'dialog' },
  materialDivider: component('MaterialDividerView'),
  materialFocusRegion: material('MaterialFocusRegion'),
  materialGaugeTrack: material('GaugeTrackView'),
  materialGradient: component('MaterialGradientView'),
  materialGroup: ios('SystemMaterialGroupView'),
  materialInput: material('MaterialInputView'),
  materialLabel: control('MaterialLabelView'),
  materialListItem: component('MaterialListItemView'),
  materialMap: control('MaterialMapView'),
  materialMenu: control('MaterialInteractionView'),
  materialNavigation: control('MaterialNavigationView'),
  materialPageControl: material('MaterialPageControl'),
  materialPageTabs: material('MaterialPageTabs'),
  materialPhoto: control('MaterialPhotoView'),
  materialPortalRelay: material('PortalRelayView'),
  materialPresentationWindow: material('MaterialPresentationWindow'),
  materialProgress: component('MaterialProgressView'),
  materialReaderGroup: material('MaterialReaderGroup'),
  materialSectionViewport: material('MaterialSectionViewport'),
  materialSelectableText: control('MaterialSelectableTextView'),
  materialServiceButton: control('MaterialServiceButtonView'),
  materialShape: component('MaterialShapeView'),
  materialSheetBackdrop: material('MaterialSheetBackdropAnchor'),
  materialSheetFrame: material('MaterialSheetFrame'),
  materialSurface: ios('SystemMaterialView'),
  materialSymbol: control('MaterialSymbolView'),
  materialTabs: component('MaterialTabsView'),
  materialTextField: material('MaterialTextFieldView'),
  materialToast: { ...native('ThestralMaterialControls'), method: 'showToast' },
  materialTooltip: control('MaterialTooltipView'),
  modal: rn('Modal'),
  nativeAlert: { ...native('ThestralPresentation'), method: 'alert' },
  nativeContextMenu: native('NativeMenuAdapter', 'ContextMenu'),
  nativeMenu: native('NativeMenuAdapter', 'Menu'),
  navigationAccessory: native('ThestralNavigationTypography', 'NavigationAccessoryView'),
  navigationButton: native('ThestralNavigationTypography', 'NavigationItemButtonView'),
  navigationPortrait: native('ThestralNavigationTypography', 'NavigationPortraitView'),
  navigationScroll: native('ThestralNavigationTypography', 'NavigationScrollRegionView'),
  navigationSearch: native('ThestralNavigationTypography', 'NavigationSearchFontView'),
  navigationSidebar: native('ThestralNavigationTypography', 'NavigationSidebarView'),
  navigationTitle: native('ThestralNavigationTypography', 'NavigationItemTitleView'),
  pageIndicator: ios('PageIndicatorView'),
  presentation: native('ThestralPresentation'),
  presentationContent: native('ThestralPresentation', 'PresentationContentView'),
  refreshControl: rn('RefreshControl'),
  scroll: rn('ScrollView'),
  serviceButton: native('ThestralPlaces', 'ServiceButtonView'),
  swipeAction: behaviour('SwipeActionView'),
  switch: rn('Switch'),
  systemChart: native('ThestralChart', 'SystemChartView'),
  systemDivider: component('SystemDividerView'),
  systemEmpty: component('SystemEmptyView'),
  systemGaugeTrack: ios('GaugeTrackView'),
  systemInput: ios('SystemInputView'),
  systemLabel: component('SystemLabelView'),
  systemListItem: component('SystemListItemView'),
  systemMenu: native('ThestralInteraction', 'InteractionMenuView'),
  systemPortalRelay: native('ThestralPresentation', 'PortalRelayView'),
  systemProgress: component('SystemProgressView'),
  systemShape: component('SystemShapeView'),
  systemSymbol: native('ThestralAppearance', 'SystemSymbolView'),
  systemTextPlaceholder: component('SystemTextPlaceholderView'),
  textInput: rn('TextInput'),
  toast: native('Burnt'),
  tooltip: ios('TooltipView'),
  view: rn('View'),
  webView: native('ThestralWebView', 'DocumentWebView'),
  windowTint: ios('SystemWindowTintView'),
}

function bindHost(choice: MobileDecision): Mobile {
  if (choice.kind === 'unavailable') return choice
  const host = hosts[choice.host]
  return choice.kind === 'drawn'
    ? { ...host, kind: 'drawn', reason: choice.reason }
    : host
}

// Preserve lazy capability reads. Some registries install getters on their
// modules, so only inspect the feature that a control actually requests.
function platformEntry(rule: MobileRule, platform: 'ios' | 'android'): PlatformEntry {
  if (typeof rule !== 'function') return bindHost(rule)
  return ({ version, liquidGlassActive, isPad, modules }) =>
    bindHost(
      rule({
        version,
        liquidGlassActive,
        isPad,
        get alert() {
          return typeof modules.ThestralPresentation?.alert === 'function'
        },
        get dialog() {
          return typeof modules.ThestralMaterial?.dialog === 'function'
        },
        get divider() {
          return !!modules.ThestralComponents?.swiftDivider
        },
        get touchTooltips() {
          return modules.ThestralGlass?.touchTooltips === true
        },
        get portalRelay() {
          return !!(
            platform === 'ios' ? modules.ThestralPresentation : modules.ThestralMaterial
          )?.portalRelay
        },
      })
    )
}

export const controlImplementations: Readonly<Record<NativeControl, Table>> =
  Object.fromEntries(
    Object.entries(controlDecisions).map(([name, rule]) => [
      name,
      {
        ios: platformEntry(rule.ios, 'ios'),
        android: platformEntry(rule.android, 'android'),
        web: rule.web,
      },
    ])
  ) as Record<NativeControl, Table>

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
