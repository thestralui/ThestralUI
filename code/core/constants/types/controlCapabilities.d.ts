export type ControlPlatform = "ios" | "android" | "web";
export type ControlCapabilities = Readonly<{
	platform: ControlPlatform;
	version: number;
	isPad?: boolean;
	liquidGlassActive: boolean;
	modules: Readonly<Record<string, any>>;
}>;
declare const registered: readonly ["ThestralGlass", "ExpoGlassEffect", "ExpoBlur", "ThestralMaterial", "ThestralMaterialControls", "ThestralPresentation", "ThestralInteraction", "ThestralPlaces", "ThestralChart", "ThestralAppearance", "ThestralComponents", "ThestralBehaviours", "ThestralWebView", "ThestralNavigationTypography"];
export declare function controlCapabilities(platform: ControlPlatform, osVersion: number | string, registry?: Record<string, any>, isPad?: boolean): ControlCapabilities;
export declare function getNativeCapabilities(): ControlCapabilities;
/** A host application can route startup and later control failures to its error boundary. */
export declare function onNativeControlFailure(listener: (failure: Error) => void): () => void;
type NativeImplementation = {
	readonly kind: "native";
	readonly module: (typeof registered)[number] | "react-native" | "react-native-screens" | "Burnt" | "NativeMenuAdapter";
	readonly view?: string;
	readonly method?: string;
};
type Unavailable = {
	readonly kind: "unavailable";
	readonly reason: string;
};
type DrawnImplementation = Omit<NativeImplementation, "kind"> & {
	readonly kind: "drawn";
	readonly reason: string;
};
type Mobile = NativeImplementation | DrawnImplementation | Unavailable;
type Web = {
	readonly kind: "web";
};
type PlatformEntry = Mobile | ((capabilities: ControlCapabilities) => Mobile);
type Table = {
	readonly ios: PlatformEntry;
	readonly android: PlatformEntry;
	readonly web: Web;
};
export type NativeControl = "Glass" | "GlassGroup" | "GlassBackdrop" | "GlassButton" | "Button" | "SystemFilterChip" | "PullDownButton" | "PopUpButton" | "Menu" | "ContextMenuRoot" | "ContextMenu" | "EditMenu" | "SelectableText" | "Alert" | "AlertTextField" | "ActionSheet" | "ShareSheet" | "NavigationBar" | "NavigationLargeTitle" | "NavigationSearchField" | "NavigationToolbar" | "NavigationTabs" | "NavigationHeaderCircle" | "NavigationAccessoryButton" | "NavigationPortrait" | "NavigationSidebar" | "NavigationSplitView" | "Sheet" | "SheetFrame" | "SheetBackdrop" | "Popover" | "SystemToggle" | "SystemSlider" | "SystemStepper" | "SystemSegmentedControl" | "SystemPicker" | "SystemDatePicker" | "SystemColorWell" | "SystemColorPicker" | "SystemTextField" | "PageIndicator" | "PageAdjustment" | "Gauge" | "GaugeGroup" | "Chart" | "WebView" | "SystemSymbol" | "ControlSymbol" | "SwipeActionRow" | "CardInteraction" | "CommandScope" | "ScrollFocusRegion" | "SectionScrollView" | "ReaderRevealGroup" | "SystemWindowTint" | "SystemServiceButton" | "Map" | "LivePhoto" | "Select" | "Slider" | "SliderRange" | "ToggleGroup" | "ToggleGroupMultiple" | "Switch" | "Spinner" | "Input" | "TextArea" | "AlertDialog" | "Toast" | "PullToRefresh" | "Checkbox" | "RadioGroup" | "Progress" | "Accordion" | "Collapsible" | "Separator" | "Card" | "Tabs" | "ListItem" | "Tooltip" | "Breadcrumbs" | "Dialog" | "Anchor" | "Portal" | "PresentationPortal";
export declare const controlImplementations: Readonly<Record<NativeControl, Table>>;
export declare function resolveControl(name: NativeControl, capabilities?: ControlCapabilities): Mobile | Web;
export declare function nativeControlFailure(component: string, reason: string): void;
export declare function guardDrawnControl(component: NativeControl, reason: string, mode?: "native" | "same-style"): boolean;
export declare function validateNativeControls(components?: readonly NativeControl[]): boolean;
export {};

//# sourceMappingURL=controlCapabilities.d.ts.map