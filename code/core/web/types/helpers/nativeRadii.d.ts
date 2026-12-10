import type { ViewStyle } from '@thestralui/react-native-types';
import type { ThestralUIComponentStateRef } from '../types.js';
type Bounds = {
    width: number;
    height: number;
};
export declare function hasNativeRadiusDrawing(style: Record<string, unknown>): boolean;
export declare function needsNativeRadiusLayout(style: ViewStyle | null | undefined): boolean;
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
type RadiusState = ThestralUIComponentStateRef & {
    radiusBounds?: Bounds;
};
export declare function fitNativeBorder(props: Record<string, any>, style: ViewStyle | null | undefined, state: RadiusState, systemRTL: boolean): ViewStyle | null | undefined;
export {};
//# sourceMappingURL=nativeRadii.d.ts.map