export { NativePortalHost, controlText as dialogTitleText } from '@thestralui/native';
import { type StyleProp, type ViewStyle } from 'react-native';
import { type ReactElement } from 'react';
export declare function dialogViewport(card: ReactElement<{
    style?: StyleProp<ViewStyle>;
}>, open: boolean): ReactElement;
export declare const dialogContentInset: {
    padding: number;
} | {
    padding?: undefined;
};
export declare function dialogSystemTitle(props: Record<string, any>, nativeID: string): import("react").FunctionComponentElement<import("@thestralui/web/types/systemLabel").SystemLabelProps> | undefined;
export declare function dialogDetent(height: unknown): {
    type: 'percent';
    value: number;
}[] | undefined;
export declare const dialogTitleStyle: {
    readonly textAlign?: "center" | undefined;
    readonly color?: import("react-native").NativeColorValue | undefined;
    readonly fontFamily: "System" | "sans-serif";
    readonly fontSize: 17 | 24;
    readonly lineHeight: number;
    readonly fontWeight: '400';
    readonly letterSpacing: 0;
};
export declare function useDialogInsets(): {
    paddingLeft: number;
    paddingRight: number;
    paddingTop: number;
    paddingBottom: number;
};
//# sourceMappingURL=dialogPresentation.native.d.ts.map