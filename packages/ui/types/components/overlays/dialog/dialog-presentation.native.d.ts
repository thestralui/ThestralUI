export { NativePortalHost, controlText as dialogTitleText, } from '../../../styling/ports/native-controls.js';
import { type StyleProp, type ViewStyle } from '../../../styling/ports/native-host.js';
import { type ReactElement } from 'react';
export declare function dialogViewport(card: ReactElement<{
    style?: StyleProp<ViewStyle>;
}>, open: boolean): ReactElement;
export declare const dialogContentInset: {
    padding: number;
} | {
    padding?: undefined;
};
export declare function dialogSystemTitle(props: Record<string, any>, nativeID: string): import("react").FunctionComponentElement<import("../../../styling/systemLabel.js").SystemLabelProps> | undefined;
export declare function dialogDetent(height: unknown): {
    type: 'percent';
    value: number;
}[] | undefined;
export declare const dialogTitleStyle: () => {
    readonly textAlign?: "center" | undefined;
    readonly color?: string | number | import("../../../styling/types/native/index.js").NativeColorValue | undefined;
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
//# sourceMappingURL=dialog-presentation.native.d.ts.map