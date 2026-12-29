import type { Focus } from '@thestralui/contracts/overlay/focus';
export declare let registerFocusable: Focus['registerFocusable'];
export declare let focusFocusable: Focus['focusFocusable'];
export declare function bindRuntimeOverlayRegistry(host: {
    registerFocusable: typeof registerFocusable;
    focusFocusable: typeof focusFocusable;
}): void;
//# sourceMappingURL=registry.d.ts.map