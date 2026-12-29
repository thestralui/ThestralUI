import type { ResponderEvent } from '../responder/index.js';
export type GestureResponderEvent = ResponderEvent;
export interface PanResponderGestureState {
    stateID: number;
    moveX: number;
    moveY: number;
    x0: number;
    y0: number;
    dx: number;
    dy: number;
    vx: number;
    vy: number;
    numberActiveTouches: number;
}
//# sourceMappingURL=gesture.d.ts.map