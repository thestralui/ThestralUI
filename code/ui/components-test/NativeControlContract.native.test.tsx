import { expect, test, vi } from 'vitest'
import { act, create } from 'react-test-renderer'
import {
  controlCapabilities,
  controlImplementations,
  guardDrawnControl,
  resolveControl,
  type NativeControl,
} from '@thestralui/constants'

// The expected registrations are independent of the resolver. A moved host or
// an added component needs a deliberate update to the contract on both systems.
const inputs = [
  'SystemToggle',
  'SystemSlider',
  'SystemStepper',
  'SystemSegmentedControl',
  'SystemPicker',
  'SystemDatePicker',
  'Select',
  'Slider',
  'ToggleGroup',
] as const
const buttons = [
  'Button',
  'PullDownButton',
  'PopUpButton',
  'SystemFilterChip',
  'Breadcrumbs',
] as const
const registrations: [readonly NativeControl[], string, string][] = [
  [
    ['Glass'],
    'ExpoGlassEffect.GlassView',
    'drawn:ThestralMaterialControls.MaterialSurfaceView',
  ],
  [['ControlGroup'], 'ThestralGlass.SystemControlGroupView', 'unavailable'],
  [
    ['SystemLabel'],
    'ThestralComponents.SystemLabelView',
    'ThestralMaterialControls.MaterialLabelView',
  ],
  [['GlassGroup'], 'ExpoGlassEffect.GlassContainer', 'drawn:react-native.View'],
  [
    ['GlassBackdrop'],
    'react-native.View',
    'drawn:ThestralMaterialControls.MaterialBackdropView',
  ],
  [
    ['GlassButton'],
    'ThestralGlass.GlassButtonView',
    'drawn:ThestralMaterialControls.MaterialActionView',
  ],
  [
    buttons,
    'ThestralGlass.GlassButtonView',
    'ThestralMaterialControls.MaterialActionView',
  ],
  [
    ['ContextMenu', 'EditMenu'],
    'ThestralInteraction.InteractionMenuView',
    'ThestralMaterialControls.MaterialInteractionView',
  ],
  [
    ['SelectableText'],
    'react-native.TextInput',
    'ThestralMaterialControls.MaterialSelectableTextView',
  ],
  [
    ['Alert', 'AlertTextField', 'ShareSheet', 'ActionSheet'],
    'ThestralPresentation',
    'ThestralMaterial',
  ],
  [
    ['NavigationBar', 'NavigationLargeTitle'],
    'ThestralNavigationTypography.NavigationItemTitleView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['NavigationSearchField', 'NavigationToolbar'],
    'ThestralNavigationTypography.NavigationSearchFontView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['NavigationTabs', 'NavigationSplitView'],
    'ThestralNavigationTypography.NavigationScrollRegionView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['NavigationHeaderCircle'],
    'ThestralNavigationTypography.NavigationItemButtonView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['NavigationAccessoryButton'],
    'ThestralNavigationTypography.NavigationAccessoryView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['NavigationSidebar'],
    'ThestralNavigationTypography.NavigationSidebarView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [
    ['Dialog', 'Popover'],
    'ThestralPresentation.PresentationContentView',
    'ThestralMaterialControls.MaterialDialogView',
  ],
  [
    ['Sheet'],
    'ThestralPresentation.PresentationContentView',
    'react-native-screens.RNSFormSheetHost',
  ],
  [
    ['SheetFrame'],
    'ThestralPresentation.PresentationContentView',
    'ThestralMaterial.MaterialSheetFrame',
  ],
  [
    ['SheetBackdrop'],
    'ThestralPresentation.PresentationContentView',
    'ThestralMaterial.MaterialSheetBackdropAnchor',
  ],
  [
    ['PresentationPortal'],
    'ThestralPresentation.PresentationContentView',
    'ThestralMaterial.MaterialPresentationWindow',
  ],
  [inputs, 'ThestralGlass.SystemInputView', 'ThestralMaterial.MaterialInputView'],
  [
    ['SystemColorWell', 'SystemColorPicker'],
    'ThestralGlass.SystemInputView',
    'drawn:ThestralMaterial.MaterialInputView',
  ],
  [
    ['SystemTextField', 'Input'],
    'ThestralGlass.SystemInputView',
    'ThestralMaterial.MaterialTextFieldView',
  ],
  [
    ['PageIndicator'],
    'ThestralGlass.PageIndicatorView',
    'ThestralMaterial.MaterialPageTabs',
  ],
  [
    ['PageAdjustment'],
    'ThestralGlass.PageIndicatorView',
    'ThestralMaterial.MaterialPageControl',
  ],
  [['Gauge'], 'ThestralGlass.GaugeTrackView', 'ThestralMaterial.GaugeTrackView'],
  [['GaugeGroup'], 'ThestralGlass.GaugeTrackView', 'react-native.View'],
  [['Chart'], 'ThestralChart.SystemChartView', 'drawn:ThestralChart.MaterialChartView'],
  [['WebView'], 'ThestralWebView.DocumentWebView', 'ThestralWebView.DocumentWebView'],
  [
    ['ControlSymbol', 'SystemSymbol'],
    'ThestralAppearance.SystemSymbolView',
    'ThestralMaterialControls.MaterialSymbolView',
  ],
  [
    ['SwipeActionRow'],
    'ThestralBehaviours.SwipeActionView',
    'drawn:ThestralBehaviours.SwipeActionView',
  ],
  [
    ['CardInteraction'],
    'ThestralBehaviours.CardInteractionView',
    'ThestralBehaviours.CardInteractionView',
  ],
  [
    ['CommandScope'],
    'ThestralBehaviours.CommandScopeView',
    'ThestralBehaviours.CommandScopeView',
  ],
  [
    ['NavigationPortrait'],
    'ThestralNavigationTypography.NavigationPortraitView',
    'ThestralMaterialControls.MaterialNavigationView',
  ],
  [['ScrollFocusRegion'], 'react-native.View', 'ThestralMaterial.MaterialFocusRegion'],
  [
    ['SectionScrollView'],
    'react-native.ScrollView',
    'ThestralMaterial.MaterialSectionViewport',
  ],
  [['TextArea'], 'react-native.TextInput', 'react-native.TextInput'],
  [['Menu'], 'NativeMenuAdapter.Menu', 'NativeMenuAdapter.Menu'],
  [['ContextMenuRoot'], 'NativeMenuAdapter.ContextMenu', 'NativeMenuAdapter.ContextMenu'],
  [['ReaderRevealGroup'], 'unavailable', 'ThestralMaterial.MaterialReaderGroup'],
  [['SystemWindowTint'], 'ThestralGlass.SystemWindowTintView', 'unavailable'],
  [
    ['SystemServiceButton'],
    'ThestralPlaces.ServiceButtonView',
    'drawn:ThestralMaterialControls.MaterialServiceButtonView',
  ],
  [
    ['LivePhoto'],
    'ThestralPlaces.PairedPhotoView',
    'drawn:ThestralMaterialControls.MaterialPhotoView',
  ],
  [
    ['Map'],
    'ThestralPlaces.PlaceMapView',
    'drawn:ThestralMaterialControls.MaterialMapView',
  ],
  [
    ['SliderRange', 'ToggleGroupMultiple'],
    'drawn:react-native.View',
    'ThestralMaterial.MaterialInputView',
  ],
  [['Switch'], 'react-native.Switch', 'ThestralMaterial.MaterialInputView'],
  [['Spinner'], 'react-native.ActivityIndicator', 'react-native.ActivityIndicator'],
  [['AlertDialog'], 'react-native.Alert', 'react-native.Alert'],
  [['Toast'], 'drawn:Burnt', 'ThestralMaterialControls.showToast'],
  [
    ['Checkbox', 'RadioGroup'],
    'drawn:ThestralGlass.SystemInputView',
    'ThestralMaterial.MaterialInputView',
  ],
  [
    ['Progress'],
    'ThestralComponents.SystemProgressView',
    'ThestralComponents.MaterialProgressView',
  ],
  [
    ['ListItem'],
    'ThestralComponents.SystemListItemView',
    'ThestralComponents.MaterialListItemView',
  ],
  [
    ['Accordion', 'Collapsible'],
    'ThestralComponents.SystemDisclosureView',
    'drawn:ThestralComponents.MaterialListItemView',
  ],
  [['Card'], 'drawn:react-native.View', 'ThestralComponents.MaterialCardHost'],
  [['Empty'], 'ThestralComponents.SystemEmptyView', 'unavailable'],
  [['Gradient'], 'react-native.View', 'ThestralComponents.MaterialGradientView'],
  [
    ['Shape'],
    'ThestralComponents.SystemShapeView',
    'ThestralComponents.MaterialShapeView',
  ],
  [['TextPlaceholder'], 'ThestralComponents.SystemTextPlaceholderView', 'unavailable'],
  [['Separator'], 'react-native.View', 'ThestralComponents.MaterialDividerView'],
  [['Tabs'], 'ThestralGlass.SystemInputView', 'ThestralComponents.MaterialTabsView'],
  [
    ['Tooltip'],
    'ThestralGlass.TooltipView',
    'ThestralMaterialControls.MaterialTooltipView',
  ],
  [['Anchor'], 'react-native.Linking', 'react-native.Linking'],
  [['Portal'], 'drawn:react-native.View', 'react-native.Modal'],
  [['PullToRefresh'], 'react-native.RefreshControl', 'react-native.RefreshControl'],
]
const contracts = registrations.flatMap(([names, ios, android]) =>
  names.map((name) => ({ name, ios, android }))
)
test('the contracts exhaust the registry once, and web always uses its own implementation', () => {
  expect(contracts.map(({ name }) => name).sort()).toEqual(
    Object.keys(controlImplementations).sort()
  )
  const web = controlCapabilities('web', 0)
  for (const { name } of contracts)
    expect(resolveControl(name, web)).toEqual({ kind: 'web' })
})
for (const setup of ['ios-glass', 'ios-compat', 'android'] as const) {
  const capabilities = controlCapabilities(
    setup === 'android' ? 'android' : 'ios',
    setup === 'android' ? 31 : '26.2',
    { ThestralGlass: { liquidGlassActive: setup === 'ios-glass' } }
  )
  test.each(contracts)(
    setup + ' uses the registered platform host for $name',
    ({ name, ios, android }) => {
      const expected =
        setup === 'android'
          ? android
          : setup === 'ios-compat' && name === 'NavigationAccessoryButton'
            ? 'unavailable'
            : ios
      const entry = resolveControl(name, capabilities)
      if (entry.kind === 'web') throw new Error('Mobile resolved the web implementation')
      if (entry.kind !== 'native') expect(entry.reason.trim().length).toBeGreaterThan(0)
      const key =
        entry.kind === 'unavailable'
          ? entry.kind
          : (entry.kind === 'drawn' ? 'drawn:' : '') +
            [entry.module, entry.view ?? entry.method].filter(Boolean).join('.')
      expect(key).toBe(expected)
    }
  )
  test(setup + ' validates each native view only when it renders', async () => {
    vi.resetModules()
    const { Platform } = await import('react-native')
    const before = { OS: Platform.OS, Version: Platform.Version }
    const { platform, version } = capabilities
    vi.stubEnv('TEST_NATIVE_PLATFORM', platform)
    Object.assign(Platform, { OS: platform, Version: version })
    // The accessory exists only on a device that reports active Liquid Glass.
    const modules =
      setup === 'ios-glass' ? { ThestralGlass: { liquidGlassActive: true } } : {}
    const getViewConfig = vi.fn(() => null)
    vi.stubGlobal('expo', { modules, getViewConfig })
    try {
      const { nativeControlView } = await import('@thestralui/native')
      for (const { name, ios, android } of contracts) {
        if (setup === 'ios-compat' && name === 'NavigationAccessoryButton') continue
        const key = (platform === 'android' ? android : ios).replace(/^drawn:/, '')
        if (!/^(?:Expo|Thestral)\w+\.[A-Z]/.test(key)) continue
        const missing =
          key.startsWith('ThestralGlass.') && setup === 'ios-glass'
            ? key
            : key.split('.')[0]
        const Host = nativeControlView(name)
        await expect(
          act(async () => {
            create(<Host />)
          })
        ).rejects.toThrow(
          `[ThestralUI] ${name} on ${platform}: Missing native module ${missing}. Link it and rebuild the app.`
        )
      }
    } finally {
      Object.assign(Platform, before)
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
  test(
    setup +
      ' mounts the registered Expo hosts once per class and preserves control props',
    async () => {
      const path = require.resolve('expo-modules-core')
      const previous = require.cache[path]
      const { Module } = require('node:module')
      const expo = new Module(path)
      const load = vi.fn((module: string, view: string) => module + '.' + view)
      expo.exports = { requireNativeViewManager: load }
      require.cache[path] = expo
      vi.resetModules()
      const { Platform } = await import('react-native')
      const before = { OS: Platform.OS, Version: Platform.Version }
      const platform = setup === 'android' ? 'android' : 'ios'
      const views = contracts.flatMap(({ name, ios, android }) => {
        if (setup === 'ios-compat' && name === 'NavigationAccessoryButton') return []
        const key = (platform === 'android' ? android : ios).replace(/^drawn:/, '')
        if (!/^(?:Expo|Thestral)\w+\.[A-Z]/.test(key)) return []
        return [{ name, key }]
      })
      const registry = Object.fromEntries(views.map(({ key }) => [key.split('.')[0], {}]))
      registry.ThestralGlass = { liquidGlassActive: setup === 'ios-glass' }
      const classes = new Set(views.map(({ key }) => key))
      const getViewConfig = vi.fn((module: string, view: string) =>
        classes.has(module + '.' + view) ? {} : null
      )
      vi.stubGlobal('expo', { modules: registry, getViewConfig })
      vi.stubEnv('TEST_NATIVE_PLATFORM', platform)
      Object.assign(Platform, { OS: platform, Version: platform === 'ios' ? '26.2' : 31 })
      let tree: ReturnType<typeof create> | undefined
      try {
        const { nativeControlView } = await import('@thestralui/native')
        const controls = views.map(({ name }) => {
          const View = nativeControlView<{ testID: string }>(name)
          return <View key={name} testID={name} />
        })
        await act(async () => {
          tree = create(<>{controls}</>)
        })
        const hosts = tree!.root.findAll((node) => typeof node.type === 'string')
        expect(hosts.map((host) => [host.props.testID, host.type])).toEqual(
          views.map(({ name, key }) => [name, key])
        )
        expect(load).toHaveBeenCalledTimes(classes.size)
        expect(getViewConfig).toHaveBeenCalledTimes(classes.size)
      } finally {
        await act(async () => tree?.unmount())
        Object.assign(Platform, before)
        if (previous) require.cache[path] = previous
        else delete require.cache[path]
        vi.unstubAllGlobals()
        vi.unstubAllEnvs()
        vi.resetModules()
      }
    }
  )
}
test('the design requires both the OS API and the compatibility-aware native constant', () => {
  for (const [version, active, expected] of [
    [25, true, false],
    [26, false, false],
    ['26.2', true, true],
  ] as const) {
    const capabilities = controlCapabilities('ios', version, {
      ThestralGlass: { liquidGlassActive: active },
    })
    expect(capabilities.liquidGlassActive).toBe(expected)
    expect(resolveControl('Glass', capabilities)).toMatchObject({
      kind: 'native',
      view: version === 25 ? 'SystemMaterialView' : 'GlassView',
    })
  }
})
test('native mode rejects a drawn menu even if a caller supplies an exception from another component', () => {
  const reason = 'UIKit has no transient toast control.'
  expect(() => guardDrawnControl('ContextMenu', reason)).toThrow(
    /ContextMenu on ios.*drawn.*transient toast/
  )
  expect(guardDrawnControl('ContextMenu', reason, 'same-style')).toBe(true)
  expect(guardDrawnControl('Toast', reason)).toBe(true)
})
test('a registry is read once across entry points and an absent module cannot redirect the implementation', async () => {
  const read = vi.fn(() => ({ liquidGlassActive: false }))
  const modules = Object.defineProperty({}, 'ThestralGlass', { get: read })
  vi.stubGlobal('expo', { modules })
  try {
    vi.resetModules()
    const a = await import('@thestralui/constants')
    const snapshot = a.getNativeCapabilities()
    vi.resetModules()
    const b = await import('@thestralui/constants')
    expect(b.getNativeCapabilities()).toBe(snapshot)
    expect(read).toHaveBeenCalledOnce()
    expect(Object.isFrozen(snapshot.modules)).toBe(true)
    expect(b.resolveControl('ActionSheet')).toMatchObject({
      module: 'ThestralPresentation',
      kind: 'native',
    })
    expect(() => a.validateNativeControls(['ActionSheet'])).toThrow(
      /ActionSheet on ios.*ThestralPresentation.*rebuild/
    )
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
test('production reports a missing bridge only once and never authorizes a drawn replacement', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubGlobal('expo', { modules: {} })
  try {
    vi.resetModules()
    const controls = await import('@thestralui/constants')
    controls.validateNativeControls(['Alert', 'ActionSheet', 'ShareSheet'])
    controls.nativeControlFailure(
      'ShareSheet',
      'Missing native module ThestralPresentation.share. Link it and rebuild the app.'
    )
    expect(report).toHaveBeenCalledTimes(1)
    const listen = vi.fn()
    const stop = controls.onNativeControlFailure(listen)
    expect(listen).toHaveBeenCalledTimes(1)
    for (let i = 0; i < 2; i++)
      expect(controls.guardDrawnControl('Alert', 'drawn window')).toBe(false)
    expect(report).toHaveBeenCalledTimes(2)
    expect(listen).toHaveBeenCalledTimes(2)
    controls.nativeControlFailure('Toast', 'private rejection payload')
    expect(listen.mock.lastCall?.[0].message).toContain('private rejection payload')
    expect(report).toHaveBeenLastCalledWith(
      '[ThestralUI] Native control failed. See onNativeControlFailure.'
    )
    stop()
  } finally {
    report.mockRestore()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.resetModules()
  }
})

test('a linked module with a missing native view fails before Expo can return an empty wrapper', async () => {
  const getViewConfig = vi.fn(() => null)
  vi.stubGlobal('expo', { modules: { ThestralGlass: {} }, getViewConfig })
  try {
    vi.resetModules()
    const controls = await import('@thestralui/constants')
    for (const name of ['Slider', 'Select'] as const)
      expect(() => controls.validateNativeControls([name])).toThrow(
        /ThestralGlass\.SystemInputView.*rebuild/
      )
    expect(getViewConfig).toHaveBeenCalledExactlyOnceWith(
      'ThestralGlass',
      'SystemInputView'
    )
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})

test('iPhone keeps only the hint and iPad can install the pointer interaction', () => {
  // Apps running the older pointer-only host must keep the hint after a JS update.
  expect(
    resolveControl('Tooltip', controlCapabilities('ios', 26, {}, false))
  ).toMatchObject({
    kind: 'unavailable',
    reason: expect.stringContaining('iPhone'),
  })
  expect(
    resolveControl('Tooltip', controlCapabilities('ios', 26, {}, true))
  ).toMatchObject({
    kind: 'native',
    view: 'TooltipView',
  })
  const registry = { ThestralGlass: { touchTooltips: true } }
  expect(
    resolveControl('Tooltip', controlCapabilities('ios', 26, registry, false))
  ).toMatchObject({
    kind: 'drawn',
    module: 'ThestralGlass',
    view: 'TooltipView',
    reason: expect.stringContaining('iPhone'),
  })
})
