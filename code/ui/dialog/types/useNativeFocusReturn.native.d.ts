import type { FocusScopeProps } from '@thestralui/focus-scope';
import type { ThestralUIElement } from '@thestralui/core';
export declare function useNativeCloseAutoFocus(open: boolean | undefined, trigger: React.RefObject<ThestralUIElement | null>, handler: FocusScopeProps['onUnmountAutoFocus']): void;
export declare function useNativeFocusReturn(open: boolean | undefined, trigger: React.RefObject<ThestralUIElement | null>): import("react").ActionDispatch<[]>;
export declare function useNativeFocusEnter(open: boolean, title: React.RefObject<ThestralUIElement | null>, content: React.RefObject<ThestralUIElement | null>, onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']): void;
//# sourceMappingURL=useNativeFocusReturn.native.d.ts.map