import type { DragOwner } from '@thestralui/contracts/input/drag';
import type { Contact } from '@thestralui/contracts/input/gestures';
type Sample = Pick<Contact, 'pageX' | 'pageY'> & {
    locationX: number;
    locationY: number;
    timestamp: number;
    touches: readonly unknown[];
};
type Touch = {
    nativeEvent: Sample;
};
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
        onTouchStart: ({ nativeEvent: event }: Touch) => void;
        onTouchEnd: ({ nativeEvent: event }: Touch) => void;
        onTouchCancel(): void;
        onMoveShouldSetResponderCapture?: (({ nativeEvent: event }: Touch) => boolean) | undefined;
        onResponderMove?: (({ nativeEvent: event }: Touch) => boolean) | undefined;
        onResponderRelease?: (({ nativeEvent: event }: Touch) => void) | undefined;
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