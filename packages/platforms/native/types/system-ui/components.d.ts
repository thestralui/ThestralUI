import { type ComponentType, type ReactNode } from 'react';
type Frame = {
    testID?: string;
    style?: unknown;
    onLayout?: unknown;
    ref?: unknown;
};
type SystemHost = ComponentType<Record<string, unknown>>;
type Hosts = {
    NativeProgress: SystemHost;
    NativeDivider: SystemHost;
    NativeCard: SystemHost;
};
type Native = {
    PixelRatio: {
        roundToNearestPixel(value: number): number;
    };
    StyleSheet: {
        hairlineWidth: number;
    };
    processColor(value: string): unknown;
};
export declare function useRowSize(minimum: number): {
    style: {
        alignSelf: string;
        maxWidth: string;
        minHeight: number;
    };
    onInputSize: ({ nativeEvent }: {
        nativeEvent: {
            height: number;
        };
    }) => void;
};
export declare function createSystemComponents({ NativeProgress, NativeDivider, NativeCard }: Hosts, native: Native, android: () => boolean, hasSwiftDivider: () => boolean, platformColor: (name: string) => unknown, SystemControlFrame: ComponentType<{
    children?: ReactNode;
    style?: unknown;
}>, View: ComponentType<{
    style?: unknown;
    accessible: boolean;
}>): {
    renderProgress: (dark: boolean, { ref, style, onLayout, tint, track, ...props }: Frame & {
        value: number | null;
        tint?: string;
        track?: string;
        trackThickness?: number;
    }) => import("react").JSX.Element;
    renderCard: (dark: boolean, { variant, style, ...props }: Frame & {
        variant: string;
        children?: ReactNode;
    }, themeFill?: string) => import("react").JSX.Element;
    renderSeparator: (dark: boolean, { vertical, opaque, style, ...props }: Frame & {
        vertical?: boolean;
        opaque?: boolean;
    }) => import("react").JSX.Element;
};
export {};
//# sourceMappingURL=components.d.ts.map