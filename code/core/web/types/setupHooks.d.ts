import type { NativeTextStyleContext, useNativeTextStyle } from './contexts/NativeTextStyle.js';
import type { NativePressLabel } from './helpers/nativeControlLabels.js';
import type { ThestralUIComponentStateRef } from './types.js';
export declare const hooks: InternalHooks;
export declare const setupHooks: (next: InternalHooks) => void;
type InternalHooks = {
    textStyle?: {
        Context: typeof NativeTextStyleContext;
        PressLabel?: typeof NativePressLabel;
        useStyle: typeof useNativeTextStyle;
        compiled: WeakSet<object>;
    };
    usePropsTransform?: (elementType: any, props: Record<string, any>, stateRef: {
        current: ThestralUIComponentStateRef;
    }, willHydrate?: boolean) => any;
    setElementProps?: (node?: any) => void;
    useChildren?: (elementType: any, children: any, viewProps: Record<string, any>, isPassthrough?: boolean) => any;
    getBaseViews?: () => {
        View: any;
        Text: any;
        Pressable?: unknown;
        isRTL?: boolean;
        getPixelRatio?: () => number;
        TextAncestor: any;
        NativeText?: any;
    };
};
export {};
//# sourceMappingURL=setupHooks.d.ts.map