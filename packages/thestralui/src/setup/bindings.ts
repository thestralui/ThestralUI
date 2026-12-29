'use client'

import { normalizeColor } from './platform/core/style/to-css/normalizeColor'
import { bindFontVariables } from '@thestralui/ui/runtime/ports/fontVariables'
import * as fontVariablesHost from '@thestralui/web/styling/font-variables'
import { bindNativeFontFamily } from '@thestralui/ui/runtime/ports/nativeFontFamily'
import * as fontFamilyHost from '@thestralui/core/typography/font-family'
import { bindBehaviorsLayeringPortal } from '@thestralui/ui/behaviors/layering/Portal'
import * as indexHost from './behaviors/portal/index'
import { bindBehaviorsPositioningFloating } from '@thestralui/ui/behaviors/positioning/floating'
import * as PositioningindexHost from './positioning/index'
import { bindBehaviorsPositioningMiddlewareCommon } from '@thestralui/ui/behaviors/positioning/middleware'
import * as popupHost from '@thestralui/floating-ui/popup'
import { bindChoice } from '@thestralui/ui/runtime/ports/choice'
import * as internalRuntimeHost from './styling/internal-runtime'
import { bindComponentHost } from '@thestralui/ui/runtime/ports/component-host'
import { bindControlMode } from '@thestralui/ui/runtime/ports/control-mode'
import * as ConstantsindexHost from './constants/index'
import * as shouldRenderNativePlatformHost from './properties/shouldRenderNativePlatform'
import { bindConventions } from '@thestralui/ui/runtime/ports/conventions'
import * as conventionsHost from '@thestralui/zeego/conventions'
import { bindDoesRootSchemeMatchSystem } from '@thestralui/ui/runtime/ports/doesRootSchemeMatchSystem'
import * as doesRootSchemeMatchSystemHost from './styling/hooks/doesRootSchemeMatchSystem'
import { bindFrontend } from '@thestralui/ui/runtime/ports/frontend'
import { bindIndicatorHost } from '@thestralui/ui/runtime/ports/indicator'
import * as indicatorHost from '@thestralui/burnt/indicator'
import { bindIsDevTools } from '@thestralui/ui/runtime/ports/isDevTools'
import * as isDevToolsHost from './styling/constants/isDevTools'
import { bindSelectionEvent } from '@thestralui/ui/runtime/ports/menu-events'
import { selectionEvent } from '@thestralui/web/input/menu'
import { bindMenuCommon } from '@thestralui/ui/runtime/ports/menu'
import * as nativeMenuContextHost from '@thestralui/ui/components/overlays/menu/native-menu-context'
import { bindNativeStyleEngine } from '@thestralui/ui/runtime/ports/nativeStyleEngine'
import * as nativeStyleEngineHost from './styling/helpers/nativeStyleEngine'
import { bindResolveNativeUnits } from '@thestralui/ui/runtime/ports/resolveNativeUnits'
import * as resolveNativeUnitsHost from './styling/helpers/resolveNativeUnits'
import { bindRuntimeEnvironment } from '@thestralui/ui/runtime/environment'
import { bindRuntimeHookPortsCommon } from '@thestralui/ui/runtime/hook-ports'
import * as defaultDirectionHost from './direction/defaultDirection'
import * as timingsHost from './components/performance/timings'
import * as LayoutindexHost from './layout/index'
import { bindRuntimeOverlayDocument } from '@thestralui/ui/runtime/overlay/document'
import { bindRuntimeOverlayEscape } from '@thestralui/ui/runtime/overlay/escape'
import * as useEscapeKeydownHost from './hooks/use-escape-keydown'
import { bindRuntimeOverlayIdle } from '@thestralui/ui/runtime/overlay/idle'
import * as asyncHost from './hooks/async'
import { bindRuntimeOverlayKeyboard } from '@thestralui/ui/runtime/overlay/keyboard'
import { bindRuntimeOverlayPositioning } from '@thestralui/ui/runtime/overlay/positioning'
import { bindRuntimeOverlayProvider } from '@thestralui/ui/runtime/overlay/provider'
import * as portalRelayHost from './behaviors/portal/PortalRelay'
import { bindSafeAreaTracker } from '@thestralui/ui/runtime/ports/SafeAreaTracker'
import * as safeAreaTrackerHost from './styling/views/SafeAreaTracker'
import { bindSetElementProps } from '@thestralui/ui/runtime/ports/setElementProps'
import * as setElementPropsHost from './styling/helpers/setElementProps'
import { bindSheetCommon } from '@thestralui/ui/runtime/ports/sheet'
import { bindStyleOutput } from '@thestralui/ui/runtime/ports/styleOutput'
import * as insertStyleRuleHost from './styling/helpers/insertStyleRule'
import { bindStylingPortsGlassModules } from '@thestralui/ui/styling/ports/glass-modules'
import * as nativeModulesHost from './glass/nativeModules'
import { bindStylingPortsNativeControls } from '@thestralui/ui/styling/ports/native-controls'
import * as NativeindexHost from './native/index'
import { bindStylingPublic } from '@thestralui/ui/styling/public'
import * as StylingindexHost from './styling/index'
import { bindStylingThemeVariableOutput } from '@thestralui/ui/styling/theme/variable-output'
import * as registerCSSVariableHost from './styling/helpers/registerCSSVariable'
import { bindUseWindowStyles } from '@thestralui/ui/runtime/ports/useWindowStyles'
import * as useWindowStylesHost from './styling/hooks/useWindowStyles'
import { bindWebEnvironmentComponentHost } from '@thestralui/web/environment/component-host'
import { bindWebPropsToSkip } from '@thestralui/ui/styling/skipProps'
import * as webPropsToSkipHost from './styling/helpers/webPropsToSkip'
import { bindWebRenderingLayoutBinding } from '@thestralui/web/rendering/layout-binding'

export function installBindings() {
  bindNativeFontFamily({ nativeFontFamily: fontFamilyHost.nativeFontFamily })

  bindBehaviorsLayeringPortal({ Portal: indexHost.Portal })
  bindBehaviorsPositioningFloating({
    arrow: PositioningindexHost.arrow,
    hide: PositioningindexHost.hide,
    size: PositioningindexHost.size,
    flip: PositioningindexHost.flip,
    getOverflowAncestors: PositioningindexHost.getOverflowAncestors,
    platform: PositioningindexHost.platform,
    useFloating: PositioningindexHost.useFloating,
  } as Parameters<typeof bindBehaviorsPositioningFloating>[0])
  bindBehaviorsPositioningMiddlewareCommon({
    popupMiddleware: popupHost.popupMiddleware,
  } as Parameters<typeof bindBehaviorsPositioningMiddlewareCommon>[0])
  bindChoice({
    ChoiceInput: internalRuntimeHost.ChoiceInput,
    listenForReset: internalRuntimeHost.listenForReset,
  })
  bindComponentHost({
    ThestralUIProvider: internalRuntimeHost.ThestralUIProvider,
    setupHooks: internalRuntimeHost.setupHooks,
  })
  bindControlMode({
    getNativeCapabilities: ConstantsindexHost.getNativeCapabilities,
    resolveControl: ConstantsindexHost.resolveControl,
    nativeControlFailure: ConstantsindexHost.nativeControlFailure,
    validateNativeControls: ConstantsindexHost.validateNativeControls,
    guardDrawnControl: ConstantsindexHost.guardDrawnControl,
    shouldRenderNativePlatform: shouldRenderNativePlatformHost.shouldRenderNativePlatform,
  } as Parameters<typeof bindControlMode>[0])
  bindConventions({
    menuConventions: conventionsHost.menuConventions,
    usesSystemMenuView: conventionsHost.usesSystemMenuView,
  })
  bindDoesRootSchemeMatchSystem({
    doesRootSchemeMatchSystem: doesRootSchemeMatchSystemHost.doesRootSchemeMatchSystem,
  })
  bindFrontend({ createFrontendViews: internalRuntimeHost.createFrontendViews })
  bindIndicatorHost({
    showIndicator: indicatorHost.showIndicator,
    bindIndicator: indicatorHost.bindIndicator,
  })
  bindIsDevTools({ isDevTools: isDevToolsHost.isDevTools })
  bindSelectionEvent(selectionEvent)
  bindMenuCommon({ NativeMenuContext: nativeMenuContextHost.NativeMenuContext })
  bindNativeStyleEngine({
    getNativeStyleEngine: nativeStyleEngineHost.getNativeStyleEngine,
    nativeStyleMountMode: nativeStyleEngineHost.nativeStyleMountMode,
    captureNativeStyleRoot: nativeStyleEngineHost.captureNativeStyleRoot,
    createNativeStyleLinkState: nativeStyleEngineHost.createNativeStyleLinkState,
    registerNativeStyle: nativeStyleEngineHost.registerNativeStyle,
    linkNativeStyleHost: nativeStyleEngineHost.linkNativeStyleHost,
    updateNativeStyleLink: nativeStyleEngineHost.updateNativeStyleLink,
    queueNativeViewState: nativeStyleEngineHost.queueNativeViewState,
    supersedeNativeViewStates: nativeStyleEngineHost.supersedeNativeViewStates,
    updateNativeStyleScope: nativeStyleEngineHost.updateNativeStyleScope,
    removeNativeStyleScope: nativeStyleEngineHost.removeNativeStyleScope,
    resolveNativeStyleMapping: nativeStyleEngineHost.resolveNativeStyleMapping,
    normalizeNativeStyle: nativeStyleEngineHost.normalizeNativeStyle,
    nativeTextInputColorProps: nativeStyleEngineHost.nativeTextInputColorProps,
  })
  bindResolveNativeUnits({
    resolveNativeUnits: resolveNativeUnitsHost.resolveNativeUnits,
  })
  bindFontVariables({ fontVariables: fontVariablesHost.fontVariables })
  bindRuntimeEnvironment({
    normalizeColor,
    useIsomorphicLayoutEffect: ConstantsindexHost.useIsomorphicLayoutEffect,
    platformMatches: ConstantsindexHost.platformMatches,
    getPlatformDriver: ConstantsindexHost.getPlatformDriver,
    isAndroid: ConstantsindexHost.isAndroid,
    isClient: ConstantsindexHost.isClient,
    isIos: ConstantsindexHost.isIos,
    isNativeDesktop: ConstantsindexHost.isNativeDesktop,
    isServer: ConstantsindexHost.isServer,
    isTouchable: ConstantsindexHost.isTouchable,
    isWeb: ConstantsindexHost.isWeb,
    supportsDynamicColorIOS: ConstantsindexHost.supportsDynamicColorIOS,
    isTV: ConstantsindexHost.isTV,
  })
  bindRuntimeHookPortsCommon({
    getDefaultDirection: defaultDirectionHost.getDefaultDirection,
    readClock: timingsHost.readClock,
    LayoutMeasurementController: LayoutindexHost.LayoutMeasurementController,
    registerLayoutNode: LayoutindexHost.registerLayoutNode,
  })
  bindRuntimeOverlayDocument({ DocumentMarker: internalRuntimeHost.DocumentMarker })
  bindRuntimeOverlayEscape({
    useEscapeKeydown: useEscapeKeydownHost.useEscapeKeydown,
  } as Parameters<typeof bindRuntimeOverlayEscape>[0])
  bindRuntimeOverlayIdle({ idle: asyncHost.idle } as Parameters<
    typeof bindRuntimeOverlayIdle
  >[0])
  bindRuntimeOverlayKeyboard({ useKeyboardTarget: internalRuntimeHost.useKeyboardTarget })
  bindRuntimeOverlayPositioning({
    createFloatingEvents: PositioningindexHost.createFloatingEvents,
    useFloatingRaw: PositioningindexHost.useFloatingRaw,
    FloatingOverrideContext: PositioningindexHost.FloatingOverrideContext,
    safePolygon: PositioningindexHost.safePolygon,
    useHover: PositioningindexHost.useHover,
    useFocus: PositioningindexHost.useFocus,
    useRole: PositioningindexHost.useRole,
    useInteractions: PositioningindexHost.useInteractions,
    useDelayGroupContext: PositioningindexHost.useDelayGroupContext,
    useDelayGroup: PositioningindexHost.useDelayGroup,
    FloatingDelayGroup: PositioningindexHost.FloatingDelayGroup,
    inner: PositioningindexHost.inner,
    offset: PositioningindexHost.offset,
    shift: PositioningindexHost.shift,
    getOverflowAncestors: PositioningindexHost.getOverflowAncestors,
    useTypeahead: PositioningindexHost.useTypeahead,
    PopupTriggerMap: PositioningindexHost.PopupTriggerMap,
  } as Parameters<typeof bindRuntimeOverlayPositioning>[0])
  bindRuntimeOverlayProvider({
    portalBinding: portalRelayHost.portalBinding,
    PortalRelay: portalRelayHost.PortalRelay,
  })
  bindSafeAreaTracker({ SafeAreaTracker: safeAreaTrackerHost.SafeAreaTracker })
  bindSetElementProps({ setElementProps: setElementPropsHost.setElementProps })
  bindSheetCommon({ ThestralUIProvider: internalRuntimeHost.ThestralUIProvider })
  bindStyleOutput({
    shouldInsertStyleRules: insertStyleRuleHost.shouldInsertStyleRules,
    insertStyleRules: insertStyleRuleHost.insertStyleRules,
    getRulesForIdentifier: insertStyleRuleHost.getRulesForIdentifier,
    stopAccumulatingRules: insertStyleRuleHost.stopAccumulatingRules,
    updateRules: insertStyleRuleHost.updateRules,
  })
  bindStylingPortsGlassModules({ loadGlassModules: nativeModulesHost.loadGlassModules })
  bindStylingPortsNativeControls({
    controlHost: NativeindexHost.controlHost,
    nativeControlView: NativeindexHost.nativeControlView,
    controlText: NativeindexHost.controlText,
    getNativeMenuAdapter: NativeindexHost.getNativeMenuAdapter,
    requireNativeMenu: NativeindexHost.requireNativeMenu,
    usesNativeMenus: NativeindexHost.usesNativeMenus,
    createExpoUIMenuAdapter: NativeindexHost.createExpoUIMenuAdapter,
    PressBoundary: NativeindexHost.PressBoundary,
    unstable_claimExternalPressOwnership:
      NativeindexHost.unstable_claimExternalPressOwnership,
    unstable_releaseExternalPressOwnership:
      NativeindexHost.unstable_releaseExternalPressOwnership,
    NativePortalHost: NativeindexHost.NativePortalHost,
    getGestureHandler: NativeindexHost.getGestureHandler,
    getBurnt: NativeindexHost.getBurnt,
    getSafeArea: NativeindexHost.getSafeArea,
    getPortal: NativeindexHost.getPortal,
  })
  bindStylingPublic({
    getMutatedAutoVariableCSS: StylingindexHost.getMutatedAutoVariableCSS,
  })
  bindStylingThemeVariableOutput({
    registerCSSVariable: registerCSSVariableHost.registerCSSVariable,
    variableToCSS: registerCSSVariableHost.variableToCSS,
  })
  bindUseWindowStyles({
    useWindowStyles: useWindowStylesHost.useWindowStyles,
    useLocalInsets: useWindowStylesHost.useLocalInsets,
  })
  bindWebEnvironmentComponentHost({
    ThestralUIProvider: internalRuntimeHost.ThestralUIProvider,
    createFrontendViews: internalRuntimeHost.createFrontendViews,
  })
  bindWebPropsToSkip({ webPropsToSkip: webPropsToSkipHost.webPropsToSkip })
  bindWebRenderingLayoutBinding({
    measure: LayoutindexHost.measure,
    measureInWindow: LayoutindexHost.measureInWindow,
    createMeasure: LayoutindexHost.createMeasure,
    createMeasureInWindow: LayoutindexHost.createMeasureInWindow,
    createMeasureLayout: LayoutindexHost.createMeasureLayout,
    enable: LayoutindexHost.enable,
    useElementLayout: LayoutindexHost.useElementLayout,
  })
}
