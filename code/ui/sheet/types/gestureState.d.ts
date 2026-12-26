/**
 * Re-export gesture state from @thestralui/native.
 * Sheet uses this for backward compatibility with existing code.
 */
import { type GestureState } from '@thestralui/native';
export type { GestureState as GestureHandlerState } from '@thestralui/native';
export declare function isGestureHandlerEnabled(): boolean;
export declare function getGestureHandlerState(): GestureState;
//# sourceMappingURL=gestureState.d.ts.map