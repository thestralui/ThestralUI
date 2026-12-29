import type { SafeAreaInsets, SafeAreaFrame, SafeAreaMetrics } from "./contracts/insets.js";
export type { SafeAreaInsets, SafeAreaFrame, SafeAreaMetrics } from "./contracts/insets.js";
export type { NativePortalProps, NativePortalHostProps, NativePortalProviderProps } from "./contracts/portal.js";
import type { ViewProps } from "@thestralui/react-native-types";
export type NativePortalState = {
	enabled: boolean;
	type: "teleport" | "legacy" | null;
};
export interface GestureState {
	enabled: boolean;
	Gesture: any;
	GestureDetector: any;
	ScrollView: any;
	RootView: any;
}
export interface WorkletsState {
	enabled: boolean;
	Worklets: any;
	useRunOnJS: any;
	useWorklet: any;
	createWorkletContextValue: any;
}
export interface SafeAreaState {
	didSetup: boolean;
	enabled: boolean;
	useSafeAreaInsets: (() => SafeAreaInsets) | null;
	useSafeAreaFrame: (() => SafeAreaFrame) | null;
	initialMetrics: SafeAreaMetrics | null;
}
export interface BurntState {
	enabled: boolean;
	toast: ((options: any) => void) | null;
	dismissAllAlerts: (() => void) | null;
}
export interface KeyboardControllerState {
	enabled: boolean;
	KeyboardProvider: any;
	KeyboardAwareScrollView: any;
	useKeyboardHandler: any;
	useReanimatedKeyboardAnimation: any;
	KeyboardController: any;
	KeyboardEvents: any;
	KeyboardStickyView: any;
}
export interface PressBoundaryProps extends ViewProps {
	enabled?: boolean;
	/**
	* Alias for enabling the boundary. The behavior is limited to ThestralUI's
	* shared press ownership and does not patch arbitrary RN bubbling.
	*/
	stopPropagation?: boolean;
	debugName?: string | null;
}

//# sourceMappingURL=types.d.ts.map