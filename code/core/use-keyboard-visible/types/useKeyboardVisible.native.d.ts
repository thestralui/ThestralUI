import type { KeyboardMetrics } from "react-native";
/** The keyboard's end frame in window coordinates, including frame changes while open. */
export declare function useKeyboardFrame(): KeyboardMetrics | undefined;
export declare const keyboardVisibility: {
	useKeyboardVisible(): boolean;
	observeViewportHeight?: (report: (occluded: number) => void) => void | (() => void);
};

//# sourceMappingURL=useKeyboardVisible.native.d.ts.map