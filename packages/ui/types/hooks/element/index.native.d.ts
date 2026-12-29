export * from './useNativeRef.js';
export type { ThestralUIElementMethods, ThestralUIElement, ThestralUIWebElement, ThestralUINativeElement, } from './types.js';
export declare function useWebRef(forwardedRef?: React.ForwardedRef<any>): {
    ref: import("react").RefObject<import("../../styling/types/native/index.js").ViewInstance | null>;
    composedRef: (node: import("../../styling/types/native/index.js").ViewInstance | null) => (() => void) | undefined;
};
//# sourceMappingURL=index.native.d.ts.map