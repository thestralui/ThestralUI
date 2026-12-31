import type { Focus } from '@thestralui/contracts/overlay/focus';
export declare let registerFocusable: Focus['registerFocusable'];
export declare let focusFocusable: Focus['focusFocusable'];
export declare function bindRuntimeOverlayRegistry(host: {
    registerFocusable: typeof registerFocusable;
    focusFocusable: typeof focusFocusable;
}): void;
declare function useNativeRegisterFocusable(): (id: string, input: import("@thestralui/contracts/overlay/focus").Focusable) => () => void;
export declare const useRegisterFocusable: typeof useNativeRegisterFocusable;
declare function useNativeFocusFocusable(): (id: string, select?: boolean) => void;
export declare const useFocusFocusable: typeof useNativeFocusFocusable;
export {};
//# sourceMappingURL=registry.d.ts.map