import type { ComponentContextI, ThestralUIElement } from './types/types.js';
type ComponentContextValue = ComponentContextI & {
    fieldsetDisabled?: boolean;
    pressAxis?: 'row' | 'column';
    pressGap?: number;
    nativeOverlayRoot?: React.RefObject<ThestralUIElement | null>;
};
export declare const ComponentContext: import("./types/types.js").StyledContext<ComponentContextValue, "animatedText" | "animationDriver" | "disableSSR" | "inText" | "insets" | "language" | "parentFontSize" | "parentLineHeight" | "setParentFocusState">;
export declare const useConfiguration: () => ComponentContextValue;
export {};
//# sourceMappingURL=ComponentContext.d.ts.map