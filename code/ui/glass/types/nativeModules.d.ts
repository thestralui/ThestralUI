import type { ComponentType } from 'react';
type NativeView = ComponentType<any>;
export type GlassNativeModules = {
    GlassView?: NativeView;
    NativeInput?: NativeView;
    NativeWindowTint?: NativeView;
    NativePageControl?: NativeView;
    BlurTargetView?: NativeView;
    NativeButton?: NativeView;
    GlassContainer?: NativeView;
    BlurView?: NativeView;
};
export declare function loadGlassModules(): GlassNativeModules;
export {};
//# sourceMappingURL=nativeModules.d.ts.map