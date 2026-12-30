import type { PressHandlers } from './pressability.js';
interface Touch {
    currentTarget: number | {
        measure?(callback: (x: number, y: number, width: number, height: number, left: number, top: number) => void): void;
    };
    target: unknown;
    nativeEvent: {
        identifier: number;
        timestamp: number;
        pageX: number;
        pageY: number;
        touches: readonly unknown[];
    };
}
export declare function createPressEvents<GestureResponderEvent extends Touch>(readAndroid: () => boolean, hasExternalPressOwnership: () => boolean, useNativePressability: (config: object | null) => PressHandlers<GestureResponderEvent> | null): (events: any, viewProps: any, enabled?: boolean, _debugName?: string | null) => Record<string, (event: GestureResponderEvent) => unknown> | undefined;
export {};
//# sourceMappingURL=main-thread-press.d.ts.map