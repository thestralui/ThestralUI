import type { GlassProps } from './types.js';
export declare const defaultTint: {
    readonly regular: 'rgba(255,255,255,0.6)';
    readonly regularDark: 'rgba(0,0,0,0.6)';
    readonly clear: 'rgba(255,255,255,0.25)';
};
export declare function withPressFeedback(props: GlassProps, enabled?: boolean): import("@thestralui/web/types/helpers/mergeProps").GenericProps | GlassProps;
export declare function hasGlassAction({ onPress, onPressIn, onPressOut, onLongPress, onClick }: GlassProps, children: GlassProps['children']): boolean;
export declare function isGlassEnabled(props: GlassProps): boolean;
//# sourceMappingURL=material.d.ts.map