import type { NativePortalHostProps } from '@thestralui/contracts/overlay/portal';
import type { NativeMenuAdapter as MenuAdapter, NativeMenuModule as MenuModule } from '@thestralui/contracts/system-ui/menus';
import type { SafeAreaInsets, SafeAreaFrame } from '@thestralui/contracts/environment/insets';
import type { ScrollViewProps, ViewProps } from '../types/native/index.js';
import type { ExpoMenuViewProps } from '../../runtime/ports/menu.js';
import type { ComponentType, ReactNode } from 'react';
import type { NativeControl } from '@thestralui/core/controls/decide';
export declare let controlHost: <Props extends object = Record<string, unknown>>(name: NativeControl) => ComponentType<Props> | null;
export declare let nativeControlView: <Props extends object = Record<string, unknown>>(name: NativeControl) => ComponentType<Props>;
export declare let controlText: (node: ReactNode) => string;
type MenuPart = ComponentType<object>;
export type NativeMenuModule = MenuModule<MenuPart>;
type NativeMenuAdapter = MenuAdapter<MenuPart>;
export declare let getNativeMenuAdapter: () => NativeMenuAdapter | null;
export declare let requireNativeMenu: (name: 'Menu' | 'ContextMenuRoot') => NativeMenuModule | null;
export declare let usesNativeMenus: () => boolean;
export declare let createExpoUIMenuAdapter: (options: {
    MenuView: ComponentType<ExpoMenuViewProps>;
}) => NativeMenuAdapter;
export declare let PressBoundary: ComponentType<ViewProps & {
    enabled?: boolean;
    stopPropagation?: boolean;
    debugName?: string | null;
}>;
export declare let unstable_claimExternalPressOwnership: (name?: string | null) => object;
export declare let unstable_releaseExternalPressOwnership: (token: object | null | undefined, name?: string | null) => void;
export declare let NativePortalHost: ComponentType<NativePortalHostProps>;
export interface GestureState {
    enabled: boolean;
    Gesture: {
        Pan(): unknown;
    };
    GestureDetector: ComponentType<{
        gesture: unknown;
        children?: ReactNode;
    }>;
    ScrollView: ComponentType<ScrollViewProps>;
    RootView: ComponentType<ViewProps>;
}
export declare let getGestureHandler: () => {
    readonly isEnabled: boolean;
    readonly state: GestureState;
};
export declare let getBurnt: () => {
    readonly isEnabled: boolean;
    readonly state: {
        toast: ((options: object) => void) | null;
        dismissAllAlerts: (() => void) | null;
    };
};
export declare let getSafeArea: () => {
    readonly state: {
        useSafeAreaInsets: (() => SafeAreaInsets) | null;
        useSafeAreaFrame: (() => SafeAreaFrame) | null;
    };
    subscribe(listener: () => void): () => void;
    getInsets(): SafeAreaInsets;
    getFrame(): SafeAreaFrame;
};
export declare let getPortal: () => {
    readonly state: {
        type: 'teleport' | 'legacy' | null;
    };
};
export declare function bindStylingPortsNativeControls(host: {
    controlHost: typeof controlHost;
    nativeControlView: typeof nativeControlView;
    controlText: typeof controlText;
    getNativeMenuAdapter: typeof getNativeMenuAdapter;
    requireNativeMenu: typeof requireNativeMenu;
    usesNativeMenus: typeof usesNativeMenus;
    createExpoUIMenuAdapter: typeof createExpoUIMenuAdapter;
    PressBoundary: typeof PressBoundary;
    unstable_claimExternalPressOwnership: typeof unstable_claimExternalPressOwnership;
    unstable_releaseExternalPressOwnership: typeof unstable_releaseExternalPressOwnership;
    NativePortalHost: typeof NativePortalHost;
    getGestureHandler: typeof getGestureHandler;
    getBurnt: typeof getBurnt;
    getSafeArea: typeof getSafeArea;
    getPortal: typeof getPortal;
}): void;
export {};
//# sourceMappingURL=native-controls.d.ts.map