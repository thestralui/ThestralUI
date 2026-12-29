export type ControlHost = 'activityIndicator' | 'alert' | 'cardInteraction' | 'commandScope' | 'controlGroup' | 'disclosure' | 'formSheet' | 'glass' | 'glassButton' | 'glassGroup' | 'linking' | 'livePhoto' | 'map' | 'material' | 'materialAction' | 'materialBackdrop' | 'materialCard' | 'materialCardSurface' | 'materialChart' | 'materialDialog' | 'materialDialogMethod' | 'materialDivider' | 'materialFocusRegion' | 'materialGaugeTrack' | 'materialGradient' | 'materialGroup' | 'materialInput' | 'materialLabel' | 'materialListItem' | 'materialMap' | 'materialMenu' | 'materialNavigation' | 'materialPageControl' | 'materialPageTabs' | 'materialPhoto' | 'materialPortalRelay' | 'materialPresentationWindow' | 'materialProgress' | 'materialReaderGroup' | 'materialSectionViewport' | 'materialSelectableText' | 'materialServiceButton' | 'materialShape' | 'materialSheetBackdrop' | 'materialSheetFrame' | 'materialSurface' | 'materialSymbol' | 'materialTabs' | 'materialTextField' | 'materialToast' | 'materialTooltip' | 'modal' | 'nativeAlert' | 'nativeContextMenu' | 'nativeMenu' | 'navigationAccessory' | 'navigationButton' | 'navigationPortrait' | 'navigationScroll' | 'navigationSearch' | 'navigationSidebar' | 'navigationTitle' | 'pageIndicator' | 'presentation' | 'presentationContent' | 'refreshControl' | 'scroll' | 'serviceButton' | 'swipeAction' | 'switch' | 'systemChart' | 'systemDivider' | 'systemEmpty' | 'systemGaugeTrack' | 'systemInput' | 'systemLabel' | 'systemListItem' | 'systemMenu' | 'systemPortalRelay' | 'systemProgress' | 'systemShape' | 'systemSymbol' | 'systemTextPlaceholder' | 'textInput' | 'toast' | 'tooltip' | 'view' | 'webView' | 'windowTint';
type CapabilityFlags = Readonly<{
    version: number;
    isPad?: boolean;
    liquidGlassActive: boolean;
    alert: boolean;
    dialog: boolean;
    divider: boolean;
    touchTooltips: boolean;
    portalRelay: boolean;
}>;
type System = {
    readonly kind: 'system';
    readonly host: ControlHost;
};
type Drawn = {
    readonly kind: 'drawn';
    readonly host: ControlHost;
    readonly reason: string;
};
type Unavailable = {
    readonly kind: 'unavailable';
    readonly reason: string;
};
export type MobileDecision = System | Drawn | Unavailable;
export type MobileRule = MobileDecision | ((flags: CapabilityFlags) => MobileDecision);
type Web = {
    readonly kind: 'web';
};
type ControlRule = {
    readonly ios: MobileRule;
    readonly android: MobileRule;
    readonly web: Web;
};
export type NativeControl = 'Glass' | 'GlassGroup' | 'GlassBackdrop' | 'GlassButton' | 'Button' | 'SystemFilterChip' | 'PullDownButton' | 'PopUpButton' | 'Menu' | 'ContextMenuRoot' | 'ContextMenu' | 'EditMenu' | 'SelectableText' | 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet' | 'NavigationBar' | 'NavigationLargeTitle' | 'NavigationSearchField' | 'NavigationToolbar' | 'NavigationTabs' | 'NavigationHeaderCircle' | 'NavigationAccessoryButton' | 'NavigationPortrait' | 'NavigationSidebar' | 'NavigationSplitView' | 'Sheet' | 'SheetFrame' | 'SheetBackdrop' | 'Popover' | 'SystemToggle' | 'SystemSlider' | 'SystemStepper' | 'SystemSegmentedControl' | 'SystemPicker' | 'SystemDatePicker' | 'SystemColorWell' | 'SystemColorPicker' | 'SystemTextField' | 'PageIndicator' | 'PageAdjustment' | 'Gauge' | 'GaugeGroup' | 'Chart' | 'WebView' | 'SystemSymbol' | 'ControlSymbol' | 'SwipeActionRow' | 'CardInteraction' | 'CommandScope' | 'ScrollFocusRegion' | 'SectionScrollView' | 'ReaderRevealGroup' | 'SystemWindowTint' | 'SystemServiceButton' | 'Map' | 'LivePhoto' | 'Select' | 'Slider' | 'SliderRange' | 'ControlGroup' | 'ToggleGroup' | 'ToggleGroupMultiple' | 'Switch' | 'Spinner' | 'Input' | 'TextArea' | 'AlertDialog' | 'Toast' | 'PullToRefresh' | 'Checkbox' | 'RadioGroup' | 'Progress' | 'Accordion' | 'Collapsible' | 'Empty' | 'Gradient' | 'Shape' | 'TextPlaceholder' | 'Separator' | 'Card' | 'Tabs' | 'ListItem' | 'Tooltip' | 'Breadcrumbs' | 'SystemLabel' | 'Dialog' | 'Anchor' | 'Portal' | 'PresentationPortal';
export declare const controlDecisions: Readonly<Record<NativeControl, ControlRule>>;
export declare function acceptsDrawnControl(entry: {
    readonly kind: string;
    readonly reason?: string;
}, reason: string): boolean;
export {};
//# sourceMappingURL=decide.d.ts.map