/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 *
 * @format
 */
declare const Transitions: Readonly<{
    readonly NOT_RESPONDER: {
        readonly DELAY: "ERROR";
        readonly RESPONDER_GRANT: "RESPONDER_INACTIVE_PRESS_START";
        readonly RESPONDER_RELEASE: "ERROR";
        readonly RESPONDER_TERMINATED: "ERROR";
        readonly LONG_PRESS_DETECTED: "ERROR";
    };
    readonly RESPONDER_INACTIVE_PRESS_START: {
        readonly DELAY: "RESPONDER_ACTIVE_PRESS_START";
        readonly RESPONDER_GRANT: "ERROR";
        readonly RESPONDER_RELEASE: "NOT_RESPONDER";
        readonly RESPONDER_TERMINATED: "NOT_RESPONDER";
        readonly LONG_PRESS_DETECTED: "ERROR";
    };
    readonly RESPONDER_ACTIVE_PRESS_START: {
        readonly DELAY: "ERROR";
        readonly RESPONDER_GRANT: "ERROR";
        readonly RESPONDER_RELEASE: "NOT_RESPONDER";
        readonly RESPONDER_TERMINATED: "NOT_RESPONDER";
        readonly LONG_PRESS_DETECTED: "RESPONDER_ACTIVE_LONG_PRESS_START";
    };
    readonly RESPONDER_ACTIVE_LONG_PRESS_START: {
        readonly DELAY: "ERROR";
        readonly RESPONDER_GRANT: "ERROR";
        readonly RESPONDER_RELEASE: "NOT_RESPONDER";
        readonly RESPONDER_TERMINATED: "NOT_RESPONDER";
        readonly LONG_PRESS_DETECTED: "RESPONDER_ACTIVE_LONG_PRESS_START";
    };
    readonly ERROR: {
        readonly DELAY: "NOT_RESPONDER";
        readonly RESPONDER_GRANT: "RESPONDER_INACTIVE_PRESS_START";
        readonly RESPONDER_RELEASE: "NOT_RESPONDER";
        readonly RESPONDER_TERMINATED: "NOT_RESPONDER";
        readonly LONG_PRESS_DETECTED: "NOT_RESPONDER";
    };
}>;
type State = keyof typeof Transitions;
type Signal = keyof (typeof Transitions)[State];
type Point = {
    pageX: number;
    pageY: number;
};
type PressEvent = Pick<React.SyntheticEvent, 'persist' | 'isDefaultPrevented' | 'isPropagationStopped' | 'preventDefault' | 'stopPropagation'> & {
    nativeEvent: Partial<Point> & {
        type?: string;
        key?: string;
        changedTouches?: ArrayLike<Point>;
        touches?: ArrayLike<Point>;
    };
};
type MoveEvent = PressEvent & {
    nativeEvent: Point;
};
type KeyPress = React.KeyboardEvent<HTMLElement> & {
    target: HTMLElement;
};
type KeyRelease = KeyboardEvent & React.SyntheticEvent<HTMLElement, KeyboardEvent>;
type Config = {
    disabled?: boolean | null;
    cancelable?: boolean | null;
    delayPressStart?: number | null;
    delayPressEnd?: number | null;
    delayLongPress?: number | null;
    onPressStart?(event: PressEvent): void;
    onPressEnd?(event: PressEvent): void;
    onPressChange?: (pressed: boolean) => void;
    onLongPress?(event: PressEvent): void;
    onPressMove?(event: MoveEvent): void;
    onPress?: (event: React.MouseEvent<HTMLElement> | KeyRelease) => void;
};
/**
 * =========================== PressResponder Tutorial ===========================
 *
 * The `PressResponder` class helps you create press interactions by analyzing the
 * geometry of elements and observing when another responder (e.g. ScrollView)
 * has stolen the touch lock. It offers hooks for your component to provide
 * interaction feedback to the user:
 *
 * - When a press has activated (e.g. highlight an element)
 * - When a press has deactivated (e.g. un-highlight an element)
 * - When a press sould trigger an action, meaning it activated and deactivated
 *   while within the geometry of the element without the lock being stolen.
 *
 * A high quality interaction isn't as simple as you might think. There should
 * be a slight delay before activation. Moving your finger beyond an element's
 * bounds should trigger deactivation, but moving the same finger back within an
 * element's bounds should trigger reactivation.
 *
 * In order to use `PressResponder`, do the following:
 *
 *     const pressResponder = new PressResponder(config);
 *
 * 2. Choose the rendered component who should collect the press events. On that
 *    element, spread `pressability.getEventHandlers()` into its props.
 *
 *    return (
 *      <View {...this.state.pressResponder.getEventHandlers()} />
 *    );
 *
 * 3. Reset `PressResponder` when your component unmounts.
 *
 *    componentWillUnmount() {
 *      this.state.pressResponder.reset();
 *    }
 *
 * ==================== Implementation Details ====================
 *
 * `PressResponder` only assumes that there exists a `HitRect` node. The `PressRect`
 * is an abstract box that is extended beyond the `HitRect`.
 *
 * # Geometry
 *
 *  ┌────────────────────────┐
 *  │  ┌──────────────────┐  │ - Presses start anywhere within `HitRect`.
 *  │  │  ┌────────────┐  │  │
 *  │  │  │ VisualRect │  │  │
 *  │  │  └────────────┘  │  │ - When pressed down for sufficient amount of time
 *  │  │    HitRect       │  │   before letting up, `VisualRect` activates.
 *  │  └──────────────────┘  │
 *  │       Out Region   o   │
 *  └────────────────────│───┘
 *                       └────── When the press is released outside the `HitRect`,
 *                               the responder is NOT eligible for a "press".
 *
 * # State Machine
 *
 * ┌───────────────┐ ◀──── RESPONDER_RELEASE
 * │ NOT_RESPONDER │
 * └───┬───────────┘ ◀──── RESPONDER_TERMINATED
 *     │
 *     │ RESPONDER_GRANT (HitRect)
 *     │
 *     ▼
 * ┌─────────────────────┐          ┌───────────────────┐              ┌───────────────────┐
 * │ RESPONDER_INACTIVE_ │  DELAY   │ RESPONDER_ACTIVE_ │  T + DELAY   │ RESPONDER_ACTIVE_ │
 * │ PRESS_START         ├────────▶ │ PRESS_START       ├────────────▶ │ LONG_PRESS_START  │
 * └─────────────────────┘          └───────────────────┘              └───────────────────┘
 *
 * T + DELAY => LONG_PRESS_DELAY + DELAY
 *
 * Not drawn are the side effects of each transition. The most important side
 * effect is the invocation of `onLongPress`. Only when the browser produces a
 * `click` event is `onPress` invoked.
 */
export declare class PressResponder {
    _touchActivatePosition: any;
    _pressDelayTimeout: ReturnType<typeof setTimeout> | number | null;
    _selectionTerminated: boolean;
    _isPointerTouch: boolean;
    _longPressDelayTimeout: ReturnType<typeof setTimeout> | number | null;
    _longPressDispatched: boolean;
    _pressOutDelayTimeout: ReturnType<typeof setTimeout> | number | null;
    _touchState: State;
    _config: any;
    _eventHandlers: ReturnType<PressResponder['_createEventHandlers']> | null;
    private removeKeyUp?;
    private grant?;
    private cancelledContact;
    constructor(config: Config);
    configure(config: Config): void;
    /**
     * Resets any pending timers. This should be called on unmount.
     */
    reset(): void;
    /**
     * Returns a set of props to spread into the interactive element.
     */
    getEventHandlers(): {
        onStartShouldSetResponder: (event: Pick<React.SyntheticEvent<HTMLElement>, 'currentTarget' | 'stopPropagation'>) => boolean;
        onKeyDown: (event: KeyPress) => void;
        onResponderGrant: (event: PressEvent) => void;
        onResponderMove: (event: MoveEvent) => void;
        onResponderRelease: (event: PressEvent) => void;
        onResponderTerminate: (event: PressEvent) => void;
        onResponderTerminationRequest: (event: PressEvent) => boolean;
        onClick: (event: React.MouseEvent<HTMLElement>) => void;
        onContextMenu: (event: React.MouseEvent<HTMLElement>) => void;
    };
    _createEventHandlers(): {
        onStartShouldSetResponder: (event: Pick<React.SyntheticEvent<HTMLElement>, 'currentTarget' | 'stopPropagation'>) => boolean;
        onKeyDown: (event: KeyPress) => void;
        onResponderGrant: (event: PressEvent) => void;
        onResponderMove: (event: MoveEvent) => void;
        onResponderRelease: (event: PressEvent) => void;
        onResponderTerminate: (event: PressEvent) => void;
        onResponderTerminationRequest: (event: PressEvent) => boolean;
        onClick: (event: React.MouseEvent<HTMLElement>) => void;
        onContextMenu: (event: React.MouseEvent<HTMLElement>) => void;
    };
    /**
     * Receives a state machine signal, performs side effects of the transition
     * and stores the new state. Validates the transition as well.
     */
    _receiveSignal(signal: Signal, event: PressEvent): void;
    /**
     * Performs a transition between touchable states and identify any activations
     * or deactivations (and callback invocations).
     */
    _performTransitionSideEffects(prevState: State, nextState: State, signal: Signal, event: PressEvent): void;
    _activate(event: PressEvent): void;
    _deactivate(event: PressEvent): void;
    _handleLongPress(event: PressEvent): void;
    _cancelLongPressDelayTimeout(): void;
    _cancelPressDelayTimeout(): void;
    _cancelPressOutDelayTimeout(): void;
}
export {};
//# sourceMappingURL=PressResponder.d.ts.map