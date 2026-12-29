import type { KeyboardMetrics } from "@thestralui/react-native-types";
/** Browsers expose a visual viewport, but don't report a native keyboard frame. */
export declare function useKeyboardFrame(): KeyboardMetrics | undefined;
declare function observeViewportHeight(report: (occluded: number) => void): void | (() => void);
export declare const keyboardVisibility: {
	observeViewportHeight: typeof observeViewportHeight;
	useKeyboardVisible?: never;
};
export {};

//# sourceMappingURL=useKeyboardVisible.d.ts.map