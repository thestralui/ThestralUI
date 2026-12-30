/**
 * Structural (unstyled) frames for toast items — the behavior-first primitives.
 * Shared across web and native — imported by ToastComposable.
 *
 * These keep ONLY the structural allowlist (layout, hit targets, positioning,
 * cursor/userSelect, native `render:'button'`). The v2-look skin (background,
 * border, radius, padding, shadow, hover/press/focus color styling, text color)
 * lives in the thestralui skin (toast.skin.tsx), which is
 * also the shadcn registry source.
 */
export declare const ToastPositionWrapper: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ToastItemFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ToastCloseFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ToastActionFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const DefaultCloseIcon: () => import("react").JSX.Element;
//# sourceMappingURL=toast-item-frame.d.ts.map