import { NativeTextStyleContext, useNativeTextStyle } from './NativeTextStyle.js';
import type { ReactElement } from 'react';
import type { ThestralUIComponentStateRef } from './types/types.js';
export declare const hooks: InternalHooks;
type InternalHooks = {
    textStyle?: {
        Context: typeof NativeTextStyleContext;
        PressLabel?: (props: {
            children: ReactElement<{
                'aria-label'?: string;
            }>;
        }) => ReactElement;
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
//# sourceMappingURL=hosts.d.ts.map