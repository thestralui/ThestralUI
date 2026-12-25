import type { ComponentContextI, ThestralUIElement } from '../types.js';
type ComponentContextValue = ComponentContextI & {
    fieldsetDisabled?: boolean;
    pressAxis?: 'row' | 'column';
    pressGap?: number;
    nativeOverlayRoot?: React.RefObject<ThestralUIElement | null>;
};
export declare const ComponentContext: import("../index.js").StyledContext<ComponentContextValue, "animatedText" | "animationDriver" | "disableSSR" | "inText" | "insets" | "language" | "parentFontSize" | "parentLineHeight" | "setParentFocusState">;
export declare const useConfiguration: () => ComponentContextValue;
export {};
//# sourceMappingURL=ComponentContext.d.ts.map