import { type GestureResponderEvent } from 'react-native';
import type { DragOwner } from '@thestralui/contracts/input/drag';
type Translation = {
    translationX: number;
    translationY: number;
    velocityX: number;
    velocityY: number;
    numberOfPointers?: number;
};
export declare function responderSession(owner: DragOwner, gesture: boolean): {
    release: () => void;
    handlers: {
        onTouchStart: ({ nativeEvent: event }: GestureResponderEvent) => void;
        onTouchEnd: ({ nativeEvent: event }: GestureResponderEvent) => void;
        onTouchCancel(): void;
        onMoveShouldSetResponderCapture?: (({ nativeEvent: event }: GestureResponderEvent) => boolean) | undefined;
        onResponderMove?: (({ nativeEvent: event }: GestureResponderEvent) => boolean) | undefined;
        onResponderRelease?: (({ nativeEvent: event }: GestureResponderEvent) => void) | undefined;
        onResponderTerminate?: (() => void) | undefined;
        onResponderTerminationRequest?: (() => boolean) | undefined;
    };
    pan: {
        start(): void;
        change(event: Translation): void;
        end(event: Translation, success: boolean): void;
        finalize(): void;
    };
};
export {};
//# sourceMappingURL=drag-session.d.ts.map