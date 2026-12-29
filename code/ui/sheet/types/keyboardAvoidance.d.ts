type SnapPointsMode = 'percent' | 'constant' | 'fit' | 'mixed';
export declare function getKeyboardAdjustedSheetY({ sheetY, screenSize, isKeyboardVisible, keyboardHeight, shouldTranslate, safeAreaTop, }: {
    sheetY: number;
    screenSize: number;
    isKeyboardVisible: boolean;
    keyboardHeight: number;
    shouldTranslate: boolean;
    safeAreaTop: number;
}): number;
export declare function getSheetSnapPosition(mode: SnapPointsMode, point: string | number, screenSize: number, frameSize: number, roundToPixel: boolean): number | null;
export declare function getSheetReleasePosition({ positions, projectedEnd, currentPosition, frameSize, dismissOnSnapToBottom, snapPointsMode, isKeyboardVisible, isWeb, }: {
    positions: number[];
    projectedEnd: number;
    currentPosition: number;
    frameSize: number;
    dismissOnSnapToBottom: boolean;
    snapPointsMode: SnapPointsMode;
    isKeyboardVisible: boolean;
    isWeb: boolean;
}): number;
export declare function getKeyboardOccludedHeight({ frameSize, isKeyboardVisible, keyboardHeight, screenSize, sheetY, }: {
    frameSize: number;
    isKeyboardVisible: boolean;
    keyboardHeight: number;
    screenSize: number;
    sheetY: number | undefined;
}): number;
export {};
//# sourceMappingURL=keyboardAvoidance.d.ts.map