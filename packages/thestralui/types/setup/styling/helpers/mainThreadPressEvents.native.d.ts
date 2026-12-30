import type { nativeHost as native } from '@thestralui/native/rendering/primitives.native';
export declare const useMainThreadPressEvents: (events: any, viewProps: any, enabled?: boolean, _debugName?: string | null) => Record<string, (event: Readonly<Omit<Readonly<{
    bubbles: boolean | undefined;
    cancelable: boolean | undefined;
    currentTarget: number | native.HostInstance;
    defaultPrevented: boolean | undefined;
    dispatchConfig: Readonly<{
        registrationName: string;
    }>;
    eventPhase: number | undefined;
    preventDefault: () => void;
    isDefaultPrevented: () => boolean;
    stopPropagation: () => void;
    isPropagationStopped: () => boolean;
    isTrusted: boolean | undefined;
    nativeEvent: Readonly<{
        changedTouches: ReadonlyArray<native.NativeTouchEvent>;
        force?: number | undefined;
        identifier: number;
        locationX: number;
        locationY: number;
        pageX: number;
        pageY: number;
        target: number | undefined;
        timestamp: number;
        touches: ReadonlyArray<native.NativeTouchEvent>;
    }>;
    persist: () => void;
    target: (number | undefined) | native.HostInstance;
    timeStamp: number;
    type: string | undefined;
}>, "touchHistory"> & {
    touchHistory: Readonly<{
        indexOfSingleActiveTouch: number;
        mostRecentTimeStamp: number;
        numberActiveTouches: number;
        touchBank: ReadonlyArray<Readonly<{
            touchActive: boolean;
            startPageX: number;
            startPageY: number;
            startTimeStamp: number;
            currentPageX: number;
            currentPageY: number;
            currentTimeStamp: number;
            previousPageX: number;
            previousPageY: number;
            previousTimeStamp: number;
        }>>;
    }>;
}>) => unknown> | undefined;
//# sourceMappingURL=mainThreadPressEvents.native.d.ts.map