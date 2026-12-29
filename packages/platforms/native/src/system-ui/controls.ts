import type {
  ControlSnapshot,
  HostCatalogue,
} from '../../../../contracts/src/system-ui/controls'
import {
  controlDecisions,
  type NativeControl,
  type MobileRule,
  type MobileDecision,
} from '../../../../core/src/controls/decide'
export type ControlCapabilities = ControlSnapshot<any>
export type ControlPlatform = ControlCapabilities['platform']

export const controlModules = [
  'ThestralGlass',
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

type NativeImplementation<Peer extends string> = {
  readonly kind: 'native'
  readonly module:
    | (typeof controlModules)[number]
    | Peer
    | 'react-native'
    | 'react-native-screens'
    | 'Burnt'
    | 'NativeMenuAdapter'
  readonly view?: string
  readonly method?: string
  readonly usesSystemMaterial?: boolean
}
type Unavailable = { readonly kind: 'unavailable'; readonly reason: string }
type DrawnImplementation<Peer extends string> = Omit<
  NativeImplementation<Peer>,
  'kind'
> & {
  readonly kind: 'drawn'
  readonly reason: string
}
export type Mobile<Peer extends string> =
  | NativeImplementation<Peer>
  | DrawnImplementation<Peer>
  | Unavailable
export type Web = { readonly kind: 'web' }
type PlatformEntry<Peer extends string> =
  | Mobile<Peer>
  | ((capabilities: ControlCapabilities) => Mobile<Peer>)
export type Table<Peer extends string> = {
  readonly ios: PlatformEntry<Peer>
  readonly android: PlatformEntry<Peer>
  readonly web: Web
}
export function createControlImplementations<Peer extends string>(
  glassModule: Peer
): Readonly<Record<NativeControl, Table<Peer>>> {
  const native = (
    module: NativeImplementation<Peer>['module'],
    view?: string
  ): NativeImplementation<Peer> => ({ kind: 'native', module, view })
  const ios = (view: string) => native('ThestralGlass', view)
  const material = (view: string) => native('ThestralMaterial', view)
  const control = (view: string) => native('ThestralMaterialControls', view)
  const rn = (view: string) => native('react-native', view)
  const component = (view: string) => native('ThestralComponents', view)
  const behaviour = (view: string) => native('ThestralBehaviours', view)

  const hosts: HostCatalogue<NativeImplementation<Peer>> = {
    activityIndicator: rn('ActivityIndicator'),
    alert: rn('Alert'),
    cardInteraction: behaviour('CardInteractionView'),
    commandScope: behaviour('CommandScopeView'),
    controlGroup: ios('SystemControlGroupView'),
    disclosure: component('SystemDisclosureView'),
    formSheet: native('react-native-screens', 'RNSFormSheetHost'),
    glass: native(glassModule, 'GlassView'),
    glassButton: ios('GlassButtonView'),
    glassGroup: native(glassModule, 'GlassContainer'),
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
    materialSurface: { ...ios('SystemMaterialView'), usesSystemMaterial: true },
    materialSymbol: control('MaterialSymbolView'),
    materialTabs: component('MaterialTabsView'),
    materialTextField: material('MaterialTextFieldView'),
    materialToast: { ...native('ThestralMaterialControls'), method: 'showToast' },
    materialTooltip: control('MaterialTooltipView'),
    modal: rn('Modal'),
    nativeAlert: { ...native('ThestralPresentation'), method: 'alert' },
    nativeContextMenu: native('NativeMenuAdapter', 'ContextMenu'),
    nativeMenu: native('NativeMenuAdapter', 'Menu'),
    navigationAccessory: native(
      'ThestralNavigationTypography',
      'NavigationAccessoryView'
    ),
    navigationButton: native('ThestralNavigationTypography', 'NavigationItemButtonView'),
    navigationPortrait: native('ThestralNavigationTypography', 'NavigationPortraitView'),
    navigationScroll: native(
      'ThestralNavigationTypography',
      'NavigationScrollRegionView'
    ),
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

  function bindHost(choice: MobileDecision): Mobile<Peer> {
    if (choice.kind === 'unavailable') return choice
    const host = hosts[choice.host]
    return choice.kind === 'drawn'
      ? { ...host, kind: 'drawn', reason: choice.reason }
      : host
  }

  // Preserve lazy capability reads. Some registries install getters on their
  // modules, so only inspect the feature that a control actually requests.
  function platformEntry(
    rule: MobileRule,
    platform: 'ios' | 'android'
  ): PlatformEntry<Peer> {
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

  return Object.fromEntries(
    Object.entries(controlDecisions).map(([name, rule]) => [
      name,
      {
        ios: platformEntry(rule.ios, 'ios'),
        android: platformEntry(rule.android, 'android'),
        web: rule.web,
      },
    ])
  ) as Record<NativeControl, Table<Peer>>
}
