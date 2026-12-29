import { type RefObject } from 'react';
export declare function useIdlePan(Gesture: any): any;
export declare function sheetPan(Gesture: any, panGestureRef: RefObject<unknown>, callbacks: {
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
}): any;
//# sourceMappingURL=panGesture.d.ts.map