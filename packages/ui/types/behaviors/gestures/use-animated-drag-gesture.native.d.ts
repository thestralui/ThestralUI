/**
 * Native drag gesture handling for toast swipe-to-dismiss.
 *
 * Uses react-native-gesture-handler (RNGH) when available for proper gesture
 * coordination with ScrollView and navigation. Falls back to PanResponder.
 *
 * Pattern: same as Sheet — RNGH is accessed through @thestralui/native global
 * registry, never imported directly. The gesture is created in useMemo and
 * returns null when RNGH is not set up.
 */
import type { SwipeDirection } from './swipe-direction.js';
export interface UseAnimatedDragGestureOptions {
    direction: SwipeDirection;
    threshold: number;
    disabled?: boolean;
    expanded?: boolean;
    onDragMove: (x: number, y: number) => void;
    onDragStart?: () => void;
    onDismiss: (exitDirection: 'left' | 'right' | 'up' | 'down', velocity: number) => void;
    onCancel: () => void;
}
/**
 * Single hook — always calls the same hooks in the same order.
 * Creates RNGH gesture in useMemo (returns null if unavailable).
 * Creates PanResponder in useMemo (returns null if RNGH is used).
 * Consumer checks `gesture` to decide whether to wrap with GestureDetector.
 */
export declare function useAnimatedDragGesture(options: UseAnimatedDragGestureOptions): {
    isDragging: boolean;
    gestureHandlers: Readonly<{
        onMoveShouldSetResponder?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => boolean) | undefined;
        onMoveShouldSetResponderCapture?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => boolean) | undefined;
        onResponderGrant?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void | boolean) | undefined;
        onResponderMove?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderReject?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderRelease?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderStart?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderEnd?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderTerminate?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => void) | undefined;
        onResponderTerminationRequest?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => boolean) | undefined;
        onStartShouldSetResponder?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => boolean) | undefined;
        onStartShouldSetResponderCapture?: ((e: import("../../styling/controlInput.js").GestureResponderEvent) => boolean) | undefined;
    }>;
    gesture: unknown;
};
//# sourceMappingURL=use-animated-drag-gesture.native.d.ts.map