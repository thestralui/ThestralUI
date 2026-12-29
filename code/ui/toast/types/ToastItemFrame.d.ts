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
export declare const ToastPositionWrapper: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const ToastItemFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const ToastCloseFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const ToastActionFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const DefaultCloseIcon: () => import("react").JSX.Element;
//# sourceMappingURL=ToastItemFrame.d.ts.map