import type { RefObject } from 'react';
export declare let ThestralUIProvider: {
    getSheetGestures(): object;
};
export declare let useIdlePan: <Gesture>(Gesture: {
    Pan(): Gesture;
}) => Gesture;
export declare let sheetPan: <Gesture>(Gesture: {
    Pan(): Gesture;
}, panGestureRef: RefObject<unknown>, callbacks: {
    begin(): void;
    start(): void;
    change(event: {
        translationY: number;
        velocityY: number;
    }): void;
    end(event: {
        velocityY: number;
    }): void;
    finalize(): void;
}) => Gesture;
export declare function bindSheetCommon(host: {
    ThestralUIProvider: typeof ThestralUIProvider;
}): void;
export declare function bindSheetNative(host: {
    useIdlePan: typeof useIdlePan;
    sheetPan: typeof sheetPan;
}): void;
//# sourceMappingURL=sheet.d.ts.map