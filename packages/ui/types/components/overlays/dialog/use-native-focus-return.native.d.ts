import type { FocusScopeProps } from '../../../behaviors/focus/scope/types.js';
import type { ThestralUIElement } from '../../../styling/types/types.js';
export declare function useNativeCloseAutoFocus(open: boolean | undefined, trigger: React.RefObject<ThestralUIElement | null>, handler: FocusScopeProps['onUnmountAutoFocus']): void;
export declare function useNativeFocusReturn(open: boolean | undefined, trigger: React.RefObject<ThestralUIElement | null>): import("react").ActionDispatch<[]>;
export declare function useNativeFocusEnter(open: boolean, title: React.RefObject<ThestralUIElement | null>, content: React.RefObject<ThestralUIElement | null>, onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']): void;
//# sourceMappingURL=use-native-focus-return.native.d.ts.map