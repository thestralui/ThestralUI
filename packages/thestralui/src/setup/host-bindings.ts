import { getCSSStylesAtomic } from '@thestralui/ui/styling/getCSSStylesAtomic'
import { bindHostStyles } from '@thestralui/web/rendering/host-styles'
import { useTypography } from '@thestralui/ui/styling/typography/typographyContext'
import { useDidFinishSSR } from '@thestralui/ui/runtime/hydration/index'
import { bindAfterPaint } from '@thestralui/ui/runtime/ports/afterPaint'
import * as afterPaintHost from '@thestralui/web/environment/after-paint'
import { bindAspectRatio } from '@thestralui/ui/runtime/ports/aspect-ratio'
import * as aspectRatioHost from '@thestralui/web/rendering/aspect-ratio'
import { bindBreadcrumbFocus } from '@thestralui/ui/runtime/ports/breadcrumb-focus'
import * as breadcrumbFocusHost from '@thestralui/web/overlay/breadcrumb-focus'
import { bindBrowserStyles } from '@thestralui/ui/runtime/ports/browserStyles'
import * as browserStylesHost from '@thestralui/web/styling/browserStyles'
import { bindButtonLabel } from '@thestralui/ui/runtime/ports/button-label'
import * as buttonLabelHost from '@thestralui/web/rendering/button-label'
import { bindCapture } from '@thestralui/ui/runtime/ports/capture'
import * as captureHost from '@thestralui/web/input/capture'
import { bindCardMove } from '@thestralui/ui/runtime/ports/card-move'
import * as cardMoveHost from '@thestralui/web/input/card-move'
import { bindChartLayout } from '@thestralui/ui/runtime/ports/chart-layout'
import * as chartLayoutHost from '@thestralui/web/rendering/chart-layout'
import { bindCheckbox } from '@thestralui/ui/runtime/ports/checkbox'
import * as checkboxHost from '@thestralui/web/system-ui/checkbox'
import { bindCheckboxKeys } from '@thestralui/ui/runtime/ports/checkbox-keys'
import * as InputcheckboxHost from '@thestralui/web/input/checkbox'
import { bindChoiceOwner } from '@thestralui/ui/runtime/ports/choice-owner'
import * as choiceOwnerHost from '@thestralui/web/system-ui/choice-owner'
import { bindClippedText } from '@thestralui/ui/runtime/ports/clippedText'
import * as clippedTextHost from '@thestralui/web/rendering/clipped-text'
import { bindContextMenu } from '@thestralui/ui/runtime/ports/context-menu'
import * as contextMenuHost from '@thestralui/web/overlay/context-menu'
import { bindCssVariables } from '@thestralui/ui/runtime/ports/cssVariables'
import * as variablesHost from '@thestralui/web/styling/variables'
import { bindDialogFocus } from '@thestralui/ui/runtime/ports/dialog-focus'
import * as dialogFocusHost from '@thestralui/web/overlay/dialog-focus'
import { bindDialogLabels } from '@thestralui/ui/runtime/ports/dialog-labels'
import * as dialogLabelsHost from '@thestralui/web/rendering/dialog-labels'
import { bindDirection } from '@thestralui/ui/runtime/ports/direction'
import * as directionHost from '@thestralui/web/environment/direction'
import { bindDocumentMarker } from '@thestralui/ui/runtime/ports/DocumentMarker'
import * as documentMarkerHost from '@thestralui/web/rendering/document-marker'
import { bindDrag } from '@thestralui/ui/runtime/ports/drag'
import * as dragHost from '@thestralui/web/input/drag'
import { bindDragTransfer } from '@thestralui/ui/runtime/ports/drag-transfer'
import * as dragTransferHost from '@thestralui/web/input/drag-transfer'
import { bindEffects } from '@thestralui/ui/runtime/ports/effects'
import * as effectsHost from '@thestralui/web/system-ui/effects'
import { bindForm } from '@thestralui/ui/runtime/ports/form'
import * as formHost from '@thestralui/web/system-ui/form'
import { bindFormControl } from '@thestralui/ui/runtime/ports/form-control'
import * as formControlHost from '@thestralui/web/rendering/form-control'
import { bindGradientColor } from '@thestralui/ui/runtime/ports/gradient-color'
import * as gradientColorHost from '@thestralui/web/rendering/gradient-color'
import { bindGroupDirection } from '@thestralui/ui/runtime/ports/group-direction'
import * as groupDirectionHost from '@thestralui/web/rendering/layout/group-direction'
import { bindImageRequests } from '@thestralui/ui/runtime/ports/image-requests'
import * as imageRequestsHost from '@thestralui/web/rendering/image-requests'
import { bindInputControls } from '@thestralui/ui/runtime/ports/input-controls'
import * as inputControlsHost from '@thestralui/web/system-ui/input-controls'
import { bindInputEvents } from '@thestralui/ui/runtime/ports/inputEvents'
import * as componentEventsHost from '@thestralui/web/input/component-events'
import { bindInsertFontStyle } from '@thestralui/ui/runtime/ports/insertFontStyle'
import * as insertFontStyleHost from '@thestralui/web/styling/insert-font-style'
import { bindInspector } from '@thestralui/ui/runtime/ports/inspector'
import * as inspectorHost from '@thestralui/web/rendering/inspector'
import { bindKeyboardLayout } from '@thestralui/ui/runtime/ports/keyboard-layout'
import * as keyboardLayoutHost from '@thestralui/web/environment/keyboard-layout'
import { bindLabel } from '@thestralui/ui/runtime/ports/label'
import * as labelHost from '@thestralui/web/rendering/label'
import { bindMenuEvents } from '@thestralui/ui/runtime/ports/menu-events'
import * as menuHost from '@thestralui/web/input/menu'
import { bindMenuFocus } from '@thestralui/ui/runtime/ports/menu-focus'
import * as menuFocusHost from '@thestralui/web/overlay/menu-focus'
import { bindNavigationFocus } from '@thestralui/ui/runtime/ports/navigation-focus'
import * as navigationFocusHost from '@thestralui/web/overlay/navigation-focus'
import { bindNotificationLifetime } from '@thestralui/ui/runtime/ports/notification-lifetime'
import * as notificationLifetimeHost from '@thestralui/web/system-ui/notification-lifetime'
import { bindOptionOrder } from '@thestralui/ui/runtime/ports/option-order'
import * as optionOrderHost from '@thestralui/web/rendering/option-order'
import { bindPlacement } from '@thestralui/ui/runtime/ports/placement'
import * as placementHost from '@thestralui/web/overlay/placement'
import { bindPreferences } from '@thestralui/ui/runtime/ports/preferences'
import * as preferencesHost from '@thestralui/web/environment/preferences'
import { bindRadio } from '@thestralui/ui/runtime/ports/radio'
import * as radioHost from '@thestralui/web/input/radio'
import { bindRadioGroup } from '@thestralui/ui/runtime/ports/radio-group'
import * as radioGroupHost from '@thestralui/web/system-ui/radio-group'
import { bindRail } from '@thestralui/ui/runtime/ports/rail'
import * as railHost from '@thestralui/web/rendering/rail'
import { bindReducedMotion } from '@thestralui/ui/runtime/ports/reduced-motion'
import * as reducedMotionHost from '@thestralui/web/environment/reduced-motion'
import { bindRequestStore } from '@thestralui/ui/runtime/ports/requestStore'
import * as requestStoreHost from '@thestralui/web/server/node/request-store'
import { bindRuntimeCancellation } from '@thestralui/ui/runtime/cancellation'
import * as errorsHost from '@thestralui/web/overlay/idle/errors'
import { bindRuntimeOverlayDismissal } from '@thestralui/ui/runtime/overlay/dismissal'
import * as dismissalOrderHost from '@thestralui/web/overlay/dismissal-order'
import { bindRuntimeOverlayFocus } from '@thestralui/ui/runtime/overlay/focus'
import * as focusTrapHost from '@thestralui/web/overlay/focus-trap'
import { bindRuntimeOverlayGuards } from '@thestralui/ui/runtime/overlay/guards'
import * as focusGuardsHost from '@thestralui/web/overlay/focus-guards'
import { bindRuntimeOverlayLayers } from '@thestralui/ui/runtime/overlay/layers'
import * as dismissableHost from '@thestralui/web/overlay/dismissable'
import { bindRuntimeOverlayOrder } from '@thestralui/ui/runtime/overlay/order'
import * as collectionHost from '@thestralui/web/rendering/collection'
import { bindRuntimeOverlayPopupLayout } from '@thestralui/ui/runtime/overlay/popup-layout'
import * as positionHost from '@thestralui/web/overlay/position'
import { bindRuntimeOverlayPortal } from '@thestralui/ui/runtime/overlay/portal'
import * as portalHost from '@thestralui/web/overlay/portal'
import { bindRuntimeOverlayRelocate } from '@thestralui/ui/runtime/overlay/relocate'
import * as relocateHost from '@thestralui/web/overlay/relocate'
import { bindRuntimeOverlayRenderer } from '@thestralui/ui/runtime/overlay/renderer'
import * as reactDomHost from '@thestralui/web/overlay/renderer'
import { bindRuntimeOverlayRoving } from '@thestralui/ui/runtime/overlay/roving'
import * as rovingFocusHost from '@thestralui/web/overlay/roving-focus'
import { bindRuntimeOverlayScrollLock } from '@thestralui/ui/runtime/overlay/scroll-lock'
import * as scrollLockHost from '@thestralui/web/overlay/scroll-lock'
import { bindSelectEvents } from '@thestralui/ui/runtime/ports/select-events'
import * as selectEventsHost from '@thestralui/web/input/select-events'
import { bindSelectField } from '@thestralui/ui/runtime/ports/select-field'
import * as selectFieldHost from '@thestralui/web/system-ui/select-field'
import { bindSelectLayout } from '@thestralui/ui/runtime/ports/select-layout'
import * as selectLayoutHost from '@thestralui/web/rendering/select-layout'
import { bindShare } from '@thestralui/ui/runtime/ports/share'
import * as shareHost from '@thestralui/web/device/share'
import { bindSheetScroll } from '@thestralui/ui/runtime/ports/sheet-scroll'
import * as sheetScrollHost from '@thestralui/web/input/sheet-scroll'
import { bindSliderLayout } from '@thestralui/ui/runtime/ports/slider-layout'
import * as sliderLayoutHost from '@thestralui/web/rendering/slider-layout'
import { bindStyleAttributes } from '@thestralui/ui/runtime/ports/styleAttributes'
import * as attributesHost from '@thestralui/web/styling/attributes'
import { bindStylingPortsPan } from '@thestralui/ui/styling/ports/pan'
import * as indexHost from '@thestralui/web/input/pan/index'
import { bindStylingPortsResponders } from '@thestralui/ui/styling/ports/responders'
import * as ResponderindexHost from '@thestralui/web/input/responder/index'
import { bindStylingPortsScrollHost } from '@thestralui/ui/styling/ports/scroll-host'
import * as scrollHostHost from '@thestralui/web/rendering/ScrollView/scroll-host'
import { bindStylingPortsSheetViewport } from '@thestralui/ui/styling/ports/sheet-viewport'
import * as sheetViewportHost from '@thestralui/web/environment/sheet-viewport'
import { bindStylingPortsWebNavigation } from '@thestralui/ui/styling/ports/web-navigation'
import * as navigationHost from '@thestralui/web/react-native-compat/navigation'
import { bindSwitch } from '@thestralui/ui/runtime/ports/switch'
import * as switchHost from '@thestralui/web/rendering/switch'
import { bindSymbolMetrics } from '@thestralui/ui/runtime/ports/symbol-metrics'
import * as symbolMetricsHost from '@thestralui/web/environment/symbol-metrics'
import { bindTabFocus } from '@thestralui/ui/runtime/ports/tab-focus'
import * as tabFocusHost from '@thestralui/web/overlay/tab-focus'
import { bindTabLayout } from '@thestralui/ui/runtime/ports/tab-layout'
import * as tabLayoutHost from '@thestralui/web/rendering/tab-layout'
import { bindTabPress } from '@thestralui/ui/runtime/ports/tab-press'
import * as tabPressHost from '@thestralui/web/overlay/tab-press'
import { bindTextSelection } from '@thestralui/ui/runtime/ports/text-selection'
import * as textSelectionHost from '@thestralui/web/input/text-selection'
import { bindThemeRules } from '@thestralui/ui/runtime/ports/themeRules'
import * as themeRulesHost from '@thestralui/web/styling/theme-rules'
import { bindThemeStyles } from '@thestralui/ui/runtime/ports/themeStyles'
import * as themeHost from '@thestralui/web/styling/theme'
import { bindToastDrag } from '@thestralui/ui/runtime/ports/toast-drag'
import * as toastDragHost from '@thestralui/web/motion/toast-drag'
import { bindToastViewport } from '@thestralui/ui/runtime/ports/toast-viewport'
import * as toastViewportHost from '@thestralui/web/environment/toast-viewport'
import { bindToolbar } from '@thestralui/ui/runtime/ports/toolbar'
import * as toolbarHost from '@thestralui/web/overlay/toolbar'
import { bindTooltip } from '@thestralui/ui/runtime/ports/tooltip'
import * as tooltipHost from '@thestralui/web/overlay/tooltip'
import { bindTrigger } from '@thestralui/ui/runtime/ports/trigger'
import * as triggerHost from '@thestralui/web/rendering/trigger'
import { bindUpdateStyle } from '@thestralui/ui/runtime/ports/updateStyle'
import * as updateStyleHost from '@thestralui/web/styling/update-style'
import { bindWebPressKeys } from '@thestralui/ui/runtime/ports/webPressKeys'
import * as webPressKeysHost from '@thestralui/web/input/webPressKeys'
import { bindWrapStyleTags } from '@thestralui/ui/runtime/ports/wrapStyleTags'
import * as styleTagsHost from '@thestralui/web/server/style-tags'

export function installHostBindings() {
  bindHostStyles({ useTypography, useDidFinishSSR, hostAtomicStyles: getCSSStylesAtomic })
  bindAfterPaint({ afterNextPaint: afterPaintHost.afterNextPaint })
  bindAspectRatio({ supportsRatio: aspectRatioHost.supportsRatio })
  bindBreadcrumbFocus({
    openCrumbMenu: breadcrumbFocusHost.openCrumbMenu,
    restoreCrumbFocus: breadcrumbFocusHost.restoreCrumbFocus,
    crumbMenu: breadcrumbFocusHost.crumbMenu,
  })
  bindBrowserStyles({
    claimThemeClass: browserStylesHost.claimThemeClass,
    writeFontStyle: browserStylesHost.writeFontStyle,
  } as Parameters<typeof bindBrowserStyles>[0])
  bindButtonLabel({ hasButtonLabel: buttonLabelHost.hasButtonLabel })
  bindCapture({
    capturePointer: captureHost.capturePointer,
    releaseCapture: captureHost.releaseCapture,
    hasSelection: captureHost.hasSelection,
    blockSelection: captureHost.blockSelection,
    isInteractiveTarget: captureHost.isInteractiveTarget,
  })
  bindCardMove({
    cardMoveHost: cardMoveHost.cardMoveHost,
    observeCommands: cardMoveHost.observeCommands,
  })
  bindChartLayout({
    observeChart: chartLayoutHost.observeChart,
    hasChartFocus: chartLayoutHost.hasChartFocus,
    chartOffset: chartLayoutHost.chartOffset,
  })
  bindCheckbox({ setIndeterminate: checkboxHost.setIndeterminate })
  bindCheckboxKeys({
    asCheckboxInput: InputcheckboxHost.asCheckboxInput,
    observeCheckboxKeys: InputcheckboxHost.observeCheckboxKeys,
  })
  bindChoiceOwner({
    hasForm: choiceOwnerHost.hasForm,
    restoreChecked: choiceOwnerHost.restoreChecked,
  })
  bindClippedText({ observeClippedText: clippedTextHost.observeClippedText })
  bindContextMenu({
    contextAnchor: contextMenuHost.contextAnchor,
    contextPointer: contextMenuHost.contextPointer,
    restoreContextTrigger: contextMenuHost.restoreContextTrigger,
  } as Parameters<typeof bindContextMenu>[0])
  bindCssVariables({ getOrCreateVariable: variablesHost.getOrCreateVariable })
  bindDialogFocus({
    focusLeftDialog: dialogFocusHost.focusLeftDialog,
    containsDialogTrigger: dialogFocusHost.containsDialogTrigger,
    returnDialogFocus: dialogFocusHost.returnDialogFocus,
  })
  bindDialogLabels({
    hasDialogTitle: dialogLabelsHost.hasDialogTitle,
    descriptionPresent: dialogLabelsHost.descriptionPresent,
  })
  bindDirection({
    documentDirection: directionHost.documentDirection,
    elementDirection: directionHost.elementDirection,
  })
  bindDocumentMarker({ DocumentMarker: documentMarkerHost.DocumentMarker } as Parameters<
    typeof bindDocumentMarker
  >[0])
  bindDrag({ pointerBounds: dragHost.pointerBounds, captureDrag: dragHost.captureDrag })
  bindDragTransfer({ dragTransfer: dragTransferHost.dragTransfer })
  bindEffects({
    regularBlur: effectsHost.regularBlur,
    clearBlur: effectsHost.clearBlur,
    glassEffects: effectsHost.glassEffects,
  })
  bindForm({
    activateSubmitter: formHost.activateSubmitter,
    formHost: formHost.formHost,
    requestFormSubmission: formHost.requestFormSubmission,
    focusInvalid: formHost.focusInvalid,
    retainsSubmitFocus: formHost.retainsSubmitFocus,
  })
  bindFormControl({
    canValidateInput: formControlHost.canValidateInput,
    isEligibleInput: formControlHost.isEligibleInput,
    observeReset: formControlHost.observeReset,
    isDisabledInput: formControlHost.isDisabledInput,
    shouldValidateInput: formControlHost.shouldValidateInput,
    inputError: formControlHost.inputError,
    hasMissingValue: formControlHost.hasMissingValue,
    readValidity: formControlHost.readValidity,
    clearInputError: formControlHost.clearInputError,
    setInputError: formControlHost.setInputError,
    restoredText: formControlHost.restoredText,
  })
  bindGradientColor({ supportsGradientColor: gradientColorHost.supportsGradientColor })
  bindGroupDirection({ createRowDirectionRef: groupDirectionHost.createRowDirectionRef })
  bindImageRequests({ createImageRequests: imageRequestsHost.createImageRequests })
  bindInputControls({
    fieldValue: inputControlsHost.fieldValue,
    moveSegment: inputControlsHost.moveSegment,
    pageLanguage: inputControlsHost.pageLanguage,
    calendarFocus: inputControlsHost.calendarFocus,
  })
  bindInputEvents({ subscribeInput: componentEventsHost.subscribeInput })
  bindInsertFontStyle({ insertFontStyle: insertFontStyleHost.insertFontStyle })
  bindInspector({
    inspectStyles: inspectorHost.inspectStyles,
    inspectComponent: inspectorHost.inspectComponent,
  })
  bindKeyboardLayout({ appleKeyboard: keyboardLayoutHost.appleKeyboard })
  bindLabel({
    observeLabel: labelHost.observeLabel,
    disableLabel: labelHost.disableLabel,
  })
  bindMenuEvents({
    trackMenuInput: menuHost.trackMenuInput,
    observeDragEnd: menuHost.observeDragEnd,
    observeAnchorScroll: menuHost.observeAnchorScroll,
    dispatchSelection: menuHost.dispatchSelection,
    beforeSelection: menuHost.beforeSelection,
    focusFirst: menuHost.focusFirst,
    isVisibleCommand: menuHost.isVisibleCommand,
    activeMenuItem: menuHost.activeMenuItem,
    commandLabel: menuHost.commandLabel,
    focusCommand: menuHost.focusCommand,
    focusMatch: menuHost.focusMatch,
    menuKeyOrigin: menuHost.menuKeyOrigin,
    menuContains: menuHost.menuContains,
    nestedCommand: menuHost.nestedCommand,
    clickCommand: menuHost.clickCommand,
    movedIntoPanel: menuHost.movedIntoPanel,
    commandBounds: menuHost.commandBounds,
    submenuSide: menuHost.submenuSide,
    focusVisibleCommand: menuHost.focusVisibleCommand,
    focusSubmenu: menuHost.focusSubmenu,
  })
  bindMenuFocus({
    menuDirection: menuFocusHost.menuDirection,
    menuOpener: menuFocusHost.menuOpener,
    observePendingMenu: menuFocusHost.observePendingMenu,
    isMenuAnchor: menuFocusHost.isMenuAnchor,
    focusMenuCommand: menuFocusHost.focusMenuCommand,
    menuTriggerContains: menuFocusHost.menuTriggerContains,
    menuTriggerOrder: menuFocusHost.menuTriggerOrder,
    menuKeyTarget: menuFocusHost.menuKeyTarget,
    restoreMenuTrigger: menuFocusHost.restoreMenuTrigger,
  })
  bindNavigationFocus({
    blurSearch: navigationFocusHost.blurSearch,
    focusVisibleSearch: navigationFocusHost.focusVisibleSearch,
    restoreSearch: navigationFocusHost.restoreSearch,
    isSearchTarget: navigationFocusHost.isSearchTarget,
    containsSearchFocus: navigationFocusHost.containsSearchFocus,
    containsLinkSelection: navigationFocusHost.containsLinkSelection,
  })
  bindNotificationLifetime({
    observeNotification: notificationLifetimeHost.observeNotification,
  })
  bindOptionOrder({
    hasOrder: optionOrderHost.hasOrder,
    compareOrder: optionOrderHost.compareOrder,
  })
  bindPlacement({
    externalAnchor: placementHost.externalAnchor,
    readViewport: placementHost.readViewport,
    isRightToLeft: placementHost.isRightToLeft,
    readAnchor: placementHost.readAnchor,
    readPanelHeight: placementHost.readPanelHeight,
    observePlacement: placementHost.observePlacement,
    placementView: placementHost.placementView,
    virtualAnchor: placementHost.virtualAnchor,
    activeAnchor: placementHost.activeAnchor,
    hoverAnchor: placementHost.hoverAnchor,
    returnPopoverFocus: placementHost.returnPopoverFocus,
  })
  bindPreferences({ observePreferences: preferencesHost.observePreferences })
  bindRadio({
    activateRadio: radioHost.activateRadio,
    observeRadioKeys: radioHost.observeRadioKeys,
  })
  bindRadioGroup({
    observeFieldsets: radioGroupHost.observeFieldsets,
    focusRadio: radioGroupHost.focusRadio,
  })
  bindRail({
    createCellObserver: railHost.createCellObserver,
    observeRail: railHost.observeRail,
    scrollRail: railHost.scrollRail,
    atScrollStart: railHost.atScrollStart,
  })
  bindReducedMotion({ prefersReducedMotion: reducedMotionHost.prefersReducedMotion })
  bindRequestStore({ getStyleNonce: requestStoreHost.getStyleNonce })
  bindRuntimeCancellation({
    createCancellation: errorsHost.createCancellation,
    AbortError: errorsHost.AbortError,
  })
  bindRuntimeOverlayDismissal({
    nextDismissalOrder: dismissalOrderHost.nextDismissalOrder,
    registerDismissal: dismissalOrderHost.registerDismissal,
    ownsDismissal: dismissalOrderHost.ownsDismissal,
  })
  bindRuntimeOverlayFocus({
    registerScope: focusTrapHost.registerScope,
    rememberFocus: focusTrapHost.rememberFocus,
    hasVisibleFocus: focusTrapHost.hasVisibleFocus,
    enterScope: focusTrapHost.enterScope,
    observeTab: focusTrapHost.observeTab,
    scopeDocument: focusTrapHost.scopeDocument,
    activeElement: focusTrapHost.activeElement,
    isActiveScope: focusTrapHost.isActiveScope,
  } as Parameters<typeof bindRuntimeOverlayFocus>[0])
  bindRuntimeOverlayGuards({ retainGuards: focusGuardsHost.retainGuards } as Parameters<
    typeof bindRuntimeOverlayGuards
  >[0])
  bindRuntimeOverlayLayers({
    layerHost: dismissableHost.layerHost,
    layerOwner: dismissableHost.layerOwner,
    activeLayers: dismissableHost.activeLayers,
    getDismissableLayerCount: dismissableHost.getDismissableLayerCount,
    subscribeToLayerChanges: dismissableHost.subscribeToLayerChanges,
    observeLayers: dismissableHost.observeLayers,
    layersAbove: dismissableHost.layersAbove,
    registerLayer: dismissableHost.registerLayer,
    registerBranch: dismissableHost.registerBranch,
    isBranch: dismissableHost.isBranch,
    isTopLayer: dismissableHost.isTopLayer,
    pointerLayer: dismissableHost.pointerLayer,
    makeInert: dismissableHost.makeInert,
    disableOutside: dismissableHost.disableOutside,
    observePointerLayer: dismissableHost.observePointerLayer,
    consumeEscapeRelease: dismissableHost.consumeEscapeRelease,
    observePointerOutside: dismissableHost.observePointerOutside,
    observeFocusOutside: dismissableHost.observeFocusOutside,
    dispatchDiscrete: dismissableHost.dispatchDiscrete,
  })
  bindRuntimeOverlayOrder({ orderItems: collectionHost.orderItems })
  bindRuntimeOverlayPopupLayout({
    isPopupAnchor: positionHost.isPopupAnchor,
    isPopupFrame: positionHost.isPopupFrame,
    popupChild: positionHost.popupChild,
    scheduleLayout: positionHost.scheduleLayout,
    observePosition: positionHost.observePosition,
    restorePopupSize: positionHost.restorePopupSize,
    applyPopupSize: positionHost.applyPopupSize,
    publishPopupSize: positionHost.publishPopupSize,
  })
  bindRuntimeOverlayPortal({
    initialDestination: portalHost.initialDestination,
    observeDestination: portalHost.observeDestination,
    bindPortalHost: portalHost.bindPortalHost,
    registerModal: portalHost.registerModal,
    renderPortalItem: portalHost.renderPortalItem,
  } as Parameters<typeof bindRuntimeOverlayPortal>[0])
  bindRuntimeOverlayRelocate({ relocate: relocateHost.relocate } as Parameters<
    typeof bindRuntimeOverlayRelocate
  >[0])
  bindRuntimeOverlayRenderer({ createPortal: reactDomHost.createPortal })
  bindRuntimeOverlayRoving({
    activeElement: rovingFocusHost.activeElement,
    focusFirst: rovingFocusHost.focusFirst,
    tabDirection: rovingFocusHost.tabDirection,
    isConnected: rovingFocusHost.isConnected,
    shouldRestore: rovingFocusHost.shouldRestore,
    containsTarget: rovingFocusHost.containsTarget,
    focusButton: rovingFocusHost.focusButton,
    editsText: rovingFocusHost.editsText,
  })
  bindRuntimeOverlayScrollLock({
    useDisableBodyScroll: scrollLockHost.useDisableBodyScroll,
  })
  bindSelectEvents({
    observeSelectPointer: selectEventsHost.observeSelectPointer,
    isEditableComboBox: selectEventsHost.isEditableComboBox,
    hasSelectFocus: selectEventsHost.hasSelectFocus,
    focusSelectOption: selectEventsHost.focusSelectOption,
    triggerContains: selectEventsHost.triggerContains,
    restoreTriggerFocus: selectEventsHost.restoreTriggerFocus,
    selectLabelledBy: selectEventsHost.selectLabelledBy,
    focusActiveOption: selectEventsHost.focusActiveOption,
  })
  bindSelectField({
    selectField: selectFieldHost.selectField,
    restoreSelection: selectFieldHost.restoreSelection,
    selectedLabel: selectFieldHost.selectedLabel,
    observeSelectedText: selectFieldHost.observeSelectedText,
    selectValue: selectFieldHost.selectValue,
  })
  bindSelectLayout({
    sizeSelectList: selectLayoutHost.sizeSelectList,
    arrowHeight: selectLayoutHost.arrowHeight,
    selectOverflow: selectLayoutHost.selectOverflow,
    observeSelectPosition: selectLayoutHost.observeSelectPosition,
    revealSelectOption: selectLayoutHost.revealSelectOption,
    clearSelectHeight: selectLayoutHost.clearSelectHeight,
    optionLayout: selectLayoutHost.optionLayout,
    observeSelectArrows: selectLayoutHost.observeSelectArrows,
    selectListWidth: selectLayoutHost.selectListWidth,
    scrollSelectList: selectLayoutHost.scrollSelectList,
  })
  bindShare({
    getDirectShare: shareHost.getDirectShare,
    shareOptions: shareHost.shareOptions,
  })
  bindSheetScroll({ sheetScroll: sheetScrollHost.sheetScroll })
  bindSliderLayout({
    observeSlider: sliderLayoutHost.observeSlider,
    preventRailScroll: sliderLayoutHost.preventRailScroll,
    focusLeftRail: sliderLayoutHost.focusLeftRail,
    notifySliderInput: sliderLayoutHost.notifySliderInput,
  })
  bindStyleAttributes({
    THEME_CLASSNAME_PREFIX: attributesHost.THEME_CLASSNAME_PREFIX,
    FONT_DATA_ATTRIBUTE_NAME: attributesHost.FONT_DATA_ATTRIBUTE_NAME,
  })
  bindStylingPortsPan({ PanResponder: indexHost.PanResponder } as Parameters<
    typeof bindStylingPortsPan
  >[0])
  bindStylingPortsResponders({
    useResponderEvents: ResponderindexHost.useResponderEvents,
  } as Parameters<typeof bindStylingPortsResponders>[0])
  bindStylingPortsScrollHost({
    useScrollHost: scrollHostHost.useScrollHost,
    observeScrollPages: scrollHostHost.observeScrollPages,
  })
  bindStylingPortsSheetViewport({
    MIN_KEYBOARD_HEIGHT: sheetViewportHost.MIN_KEYBOARD_HEIGHT,
    getStableLayoutViewportHeight: sheetViewportHost.getStableLayoutViewportHeight,
    trackSheetViewport: sheetViewportHost.trackSheetViewport,
    getMaxViewportHeight: sheetViewportHost.getMaxViewportHeight,
    getVisibleViewportHeight: sheetViewportHost.getVisibleViewportHeight,
    getWebKeyboardResizeHeight: sheetViewportHost.getWebKeyboardResizeHeight,
    getWebVisualViewportOffsetTop: sheetViewportHost.getWebVisualViewportOffsetTop,
    getWebKeyboardBottomInset: sheetViewportHost.getWebKeyboardBottomInset,
    dismissEditable: sheetViewportHost.dismissEditable,
    observeSheetKeyboard: sheetViewportHost.observeSheetKeyboard,
    observeFocusedInput: sheetViewportHost.observeFocusedInput,
    revealFocusedInput: sheetViewportHost.revealFocusedInput,
    suspendSheetSelection: sheetViewportHost.suspendSheetSelection,
    sheetEscapeTarget: sheetViewportHost.sheetEscapeTarget,
    sheetScrollEvent: sheetViewportHost.sheetScrollEvent,
    sheetContains: sheetViewportHost.sheetContains,
  })
  bindStylingPortsWebNavigation({
    webNavigation: navigationHost.navigation,
  } as Parameters<typeof bindStylingPortsWebNavigation>[0])
  bindSwitch({
    inheritedDirection: switchHost.inheritedDirection,
    trackWidth: switchHost.trackWidth,
  })
  bindSymbolMetrics({ systemAdvances: symbolMetricsHost.systemAdvances })
  bindTabFocus({ syncTabStop: tabFocusHost.syncTabStop, focusTab: tabFocusHost.focusTab })
  bindTabLayout({
    restoreTabFocus: tabLayoutHost.restoreTabFocus,
    observeTabLayout: tabLayoutHost.observeTabLayout,
  })
  bindTabPress({
    tabPressBlocked: tabPressHost.tabPressBlocked,
    activateTab: tabPressHost.activateTab,
  })
  bindTextSelection({
    isTextArea: textSelectionHost.isTextArea,
    observeSelection: textSelectionHost.observeSelection,
    applySelection: textSelectionHost.applySelection,
  })
  bindThemeRules({
    shouldBuildThemeCSS: themeRulesHost.shouldBuildThemeCSS,
    themeRules: themeRulesHost.themeRules,
  })
  bindThemeStyles({
    retainOverride: themeHost.retainOverride,
    initialStyles: themeHost.initialStyles,
  })
  bindToastDrag({
    moveToast: toastDragHost.moveToast,
    animateSpring: toastDragHost.animateSpring,
  })
  bindToastViewport({
    observeToastHeight: toastViewportHost.observeToastHeight,
    observeToastShortcut: toastViewportHost.observeToastShortcut,
    revealToastBottom: toastViewportHost.revealToastBottom,
    toastHeight: toastViewportHost.toastHeight,
    toastContains: toastViewportHost.toastContains,
    toastFocused: toastViewportHost.toastFocused,
    focusAdjacentToast: toastViewportHost.focusAdjacentToast,
  })
  bindToolbar({
    toolbarSlot: toolbarHost.toolbarSlot,
    toolbarPortal: toolbarHost.toolbarPortal,
  })
  bindTooltip({ observeTooltipScroll: tooltipHost.observeTooltipScroll })
  bindTrigger({ canFocusTrigger: triggerHost.canFocusTrigger })
  bindUpdateStyle({ updateStyle: updateStyleHost.updateStyle })
  bindWebPressKeys({ webPressKeys: webPressKeysHost.webPressKeys })
  bindWrapStyleTags({ getStyleTags: styleTagsHost.getStyleTags })
}
