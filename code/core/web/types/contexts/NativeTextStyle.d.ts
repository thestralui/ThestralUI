import type { Context, ReactElement } from 'react';
export type NativeTextDefaults = {
    inline?: boolean;
    style: {
        color?: unknown;
        fontSize?: number;
        lineHeight?: number;
        letterSpacing?: number;
        includeFontPadding?: boolean;
    };
    render: (props: Record<string, any>) => ReactElement | null;
};
export declare const NativeTextStyleContext: Context<NativeTextDefaults | null> | undefined;
export declare function useNativeTextStyle(_ancestor?: Context<boolean>, _enabled?: boolean): NativeTextDefaults | null;
//# sourceMappingURL=NativeTextStyle.d.ts.map