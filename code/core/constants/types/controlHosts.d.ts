import { type NativeControl } from "./controlDecisions.js";
export type ControlPlatform = "ios" | "android" | "web";
export type ControlCapabilities = Readonly<{
	platform: ControlPlatform;
	version: number;
	isPad?: boolean;
	liquidGlassActive: boolean;
	modules: Readonly<Record<string, any>>;
}>;
export declare const registered: readonly ["ThestralGlass", "ExpoUI", "ExpoGlassEffect", "ExpoBlur", "ThestralMaterial", "ThestralMaterialControls", "ThestralPresentation", "ThestralInteraction", "ThestralPlaces", "ThestralChart", "ThestralAppearance", "ThestralComponents", "ThestralBehaviours", "ThestralWebView", "ThestralNavigationTypography"];
type NativeImplementation = {
	readonly kind: "native";
	readonly module: (typeof registered)[number] | "react-native" | "react-native-screens" | "Burnt" | "NativeMenuAdapter";
	readonly view?: string;
	readonly method?: string;
	readonly usesSystemMaterial?: boolean;
};
type Unavailable = {
	readonly kind: "unavailable";
	readonly reason: string;
};
type DrawnImplementation = Omit<NativeImplementation, "kind"> & {
	readonly kind: "drawn";
	readonly reason: string;
};
export type Mobile = NativeImplementation | DrawnImplementation | Unavailable;
export type Web = {
	readonly kind: "web";
};
type PlatformEntry = Mobile | ((capabilities: ControlCapabilities) => Mobile);
type Table = {
	readonly ios: PlatformEntry;
	readonly android: PlatformEntry;
	readonly web: Web;
};
export declare const controlImplementations: Readonly<Record<NativeControl, Table>>;
export {};

//# sourceMappingURL=controlHosts.d.ts.map