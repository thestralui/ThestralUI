import type { GestureResponderEvent } from './controlInput.js';
import type { ThestralUIComponentEvents } from './interfaces/ThestralUIComponentEvents.js';
type MenuPointer = {
    id: number;
    absoluteX: number;
    absoluteY: number;
    x?: number;
    y?: number;
};
type MenuTouch = {
    numberOfTouches: number;
    changedTouches?: MenuPointer[];
};
export declare class MenuPressObserver {
    begin: (event?: unknown) => void;
    end: (event?: unknown, fire?: boolean) => void;
    private origin?;
    private pressEvent;
    private accepts;
    down: (event: MenuTouch) => void;
    move: (event: MenuTouch) => void;
    up: (event: MenuTouch) => void;
    cancel: () => void;
}
type Touch = (event: GestureResponderEvent) => void;
type InputHandlers = {
    onPressIn: Touch;
    onPressOut: Touch;
    onPress: Touch;
    onTouchMove?: Touch;
    onTouchCancel?: Touch;
    onTouchEnd?: Touch;
};
export declare function createInputPress(composeEventHandlers: <E extends object>(first: (event: E) => void, second?: (event: E) => void) => ((event: E) => void) | undefined): {
    cancel: () => void;
    update(next?: Touch): void;
    handlers(events: ThestralUIComponentEvents, host: {
        onTouchMove?: Touch;
        onTouchCancel?: Touch;
        onTouchEnd?: Touch;
    }): InputHandlers;
};
export {};
//# sourceMappingURL=pressState.d.ts.map