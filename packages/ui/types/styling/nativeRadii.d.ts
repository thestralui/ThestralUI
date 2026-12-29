import type { ViewStyle } from './types/native/index.js';
import type { ThestralUIComponentStateRef } from './types/types.js';
import { type Bounds, hasNativeRadiusDrawing } from '@thestralui/core/style/to-native/radii';
export { hasNativeRadiusDrawing };
export declare function resolveNativeRadii(style: ViewStyle, bounds: Bounds | undefined, rtl: boolean): {
    frame: ViewStyle;
    needsBounds: boolean;
    needsRefit: (width: number, height: number) => boolean;
    corners: {
        borderTopLeftRadius: string | number;
        borderTopRightRadius: string | number;
        borderBottomLeftRadius: string | number;
        borderBottomRightRadius: string | number;
        borderRadius?: string | number | undefined;
    };
};
export declare function needsNativeRadiusLayout(style: ViewStyle | null | undefined): boolean;
type RadiusState = ThestralUIComponentStateRef & {
    radiusBounds?: Bounds;
};
export declare function fitNativeBorder(props: Record<string, any>, style: ViewStyle | null | undefined, state: RadiusState, systemRTL: boolean): ViewStyle | null | undefined;
//# sourceMappingURL=nativeRadii.d.ts.map