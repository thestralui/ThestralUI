/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import { AnimatedEvent, attachNativeEvent } from './AnimatedEvent.js';
import { AnimatedAddition } from './nodes/AnimatedAddition.js';
import { AnimatedDiffClamp } from './nodes/AnimatedDiffClamp.js';
import { AnimatedDivision } from './nodes/AnimatedDivision.js';
import { AnimatedInterpolation } from './nodes/AnimatedInterpolation.js';
import { AnimatedModulo } from './nodes/AnimatedModulo.js';
import { AnimatedMultiplication } from './nodes/AnimatedMultiplication.js';
import { AnimatedNode } from './nodes/AnimatedNode.js';
import { AnimatedSubtraction } from './nodes/AnimatedSubtraction.js';
import { AnimatedValue } from './nodes/AnimatedValue.js';
import { AnimatedValueXY } from './nodes/AnimatedValueXY.js';
import { createAnimatedComponent } from './createAnimatedComponent.js';
import { AnimatedColor } from './nodes/AnimatedColor.js';
declare const add: (a: any, b: any) => AnimatedAddition;
declare const subtract: (a: any, b: any) => AnimatedSubtraction;
declare const divide: (a: any, b: any) => AnimatedDivision;
declare const multiply: (a: any, b: any) => AnimatedMultiplication;
declare const modulo: (a: any, modulus: any) => AnimatedModulo;
declare const diffClamp: (a: any, min: any, max: any) => AnimatedDiffClamp;
declare const spring: (value: any, config: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: (iterations: any) => void;
    _isUsingNativeDriver: () => any;
} | {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const timing: (value: any, config: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: (iterations: any) => void;
    _isUsingNativeDriver: () => any;
} | {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const decay: (value: any, config: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: (iterations: any) => void;
    _isUsingNativeDriver: () => any;
} | {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const sequence: (animations: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const parallel: (animations: any, config: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const delay: (time: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: (iterations: any) => void;
    _isUsingNativeDriver: () => any;
} | {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const stagger: (time: any, animations: any) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => boolean;
};
declare const loop: (animation: any, { iterations, resetBeforeIteration }?: {
    iterations?: number | undefined;
    resetBeforeIteration?: boolean | undefined;
}) => {
    start: (callback: any) => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => never;
    _isUsingNativeDriver: () => any;
};
declare function forkEvent(event: any, listener: any): any;
declare function unforkEvent(event: any, listener: any): void;
declare const event: (argMapping: any, config: any) => AnimatedEvent | ((...args: any[]) => void);
/**
 * The `Animated` library is designed to make animations fluid, powerful, and
 * easy to build and maintain. `Animated` focuses on declarative relationships
 * between inputs and outputs, with configurable transforms in between, and
 * simple `start`/`stop` methods to control time-based animation execution.
 * If additional transforms are added, be sure to include them in
 * AnimatedMock.js as well.
 *
 * See https://reactnative.dev/docs/animated
 */
declare const AnimatedImplementationExports: {
    /**
     * Standard value class for driving animations.  Typically initialized with
     * `new Animated.Value(0);`
     *
     * See https://reactnative.dev/docs/animated#value
     */
    Value: typeof AnimatedValue;
    /**
     * 2D value class for driving 2D animations, such as pan gestures.
     *
     * See https://reactnative.dev/docs/animatedvaluexy
     */
    ValueXY: typeof AnimatedValueXY;
    /**
     * Value class for driving color animations.
     */
    Color: typeof AnimatedColor;
    /**
     * Exported to use the Interpolation type in flow.
     *
     * See https://reactnative.dev/docs/animated#interpolation
     */
    Interpolation: typeof AnimatedInterpolation;
    /**
     * Exported for ease of type checking. All animated values derive from this
     * class.
     *
     * See https://reactnative.dev/docs/animated#node
     */
    Node: typeof AnimatedNode;
    /**
     * Animates a value from an initial velocity to zero based on a decay
     * coefficient.
     *
     * See https://reactnative.dev/docs/animated#decay
     */
    decay: typeof decay;
    /**
     * Animates a value along a timed easing curve. The Easing module has tons of
     * predefined curves, or you can use your own function.
     *
     * See https://reactnative.dev/docs/animated#timing
     */
    timing: typeof timing;
    /**
     * Animates a value according to an analytical spring model based on
     * damped harmonic oscillation.
     *
     * See https://reactnative.dev/docs/animated#spring
     */
    spring: typeof spring;
    /**
     * Creates a new Animated value composed from two Animated values added
     * together.
     *
     * See https://reactnative.dev/docs/animated#add
     */
    add: typeof add;
    /**
     * Creates a new Animated value composed by subtracting the second Animated
     * value from the first Animated value.
     *
     * See https://reactnative.dev/docs/animated#subtract
     */
    subtract: typeof subtract;
    /**
     * Creates a new Animated value composed by dividing the first Animated value
     * by the second Animated value.
     *
     * See https://reactnative.dev/docs/animated#divide
     */
    divide: typeof divide;
    /**
     * Creates a new Animated value composed from two Animated values multiplied
     * together.
     *
     * See https://reactnative.dev/docs/animated#multiply
     */
    multiply: typeof multiply;
    /**
     * Creates a new Animated value that is the (non-negative) modulo of the
     * provided Animated value.
     *
     * See https://reactnative.dev/docs/animated#modulo
     */
    modulo: typeof modulo;
    /**
     * Create a new Animated value that is limited between 2 values. It uses the
     * difference between the last value so even if the value is far from the
     * bounds it will start changing when the value starts getting closer again.
     *
     * See https://reactnative.dev/docs/animated#diffclamp
     */
    diffClamp: typeof diffClamp;
    /**
     * Starts an animation after the given delay.
     *
     * See https://reactnative.dev/docs/animated#delay
     */
    delay: typeof delay;
    /**
     * Starts an array of animations in order, waiting for each to complete
     * before starting the next. If the current running animation is stopped, no
     * following animations will be started.
     *
     * See https://reactnative.dev/docs/animated#sequence
     */
    sequence: typeof sequence;
    /**
     * Starts an array of animations all at the same time. By default, if one
     * of the animations is stopped, they will all be stopped. You can override
     * this with the `stopTogether` flag.
     *
     * See https://reactnative.dev/docs/animated#parallel
     */
    parallel: typeof parallel;
    /**
     * Array of animations may run in parallel (overlap), but are started in
     * sequence with successive delays.  Nice for doing trailing effects.
     *
     * See https://reactnative.dev/docs/animated#stagger
     */
    stagger: typeof stagger;
    /**
     * Loops a given animation continuously, so that each time it reaches the
     * end, it resets and begins again from the start.
     *
     * See https://reactnative.dev/docs/animated#loop
     */
    loop: typeof loop;
    /**
     * Takes an array of mappings and extracts values from each arg accordingly,
     * then calls `setValue` on the mapped outputs.
     *
     * See https://reactnative.dev/docs/animated#event
     */
    event: typeof event;
    /**
     * Make any React component Animatable.  Used to create `Animated.View`, etc.
     *
     * See https://reactnative.dev/docs/animated#createanimatedcomponent
     */
    createAnimatedComponent: typeof createAnimatedComponent;
    /**
     * Imperative API to attach an animated value to an event on a view. Prefer
     * using `Animated.event` with `useNativeDrive: true` if possible.
     *
     * See https://reactnative.dev/docs/animated#attachnativeevent
     */
    attachNativeEvent: typeof attachNativeEvent;
    /**
     * Advanced imperative API for snooping on animated events that are passed in
     * through props. Use values directly where possible.
     *
     * See https://reactnative.dev/docs/animated#forkevent
     */
    forkEvent: typeof forkEvent;
    unforkEvent: typeof unforkEvent;
    /**
     * Expose Event class, so it can be used as a type for type checkers.
     */
    Event: typeof AnimatedEvent;
};
export { AnimatedImplementationExports as AnimatedImplementation, AnimatedImplementationExports, };
export default AnimatedImplementationExports;
//# sourceMappingURL=AnimatedImplementation.d.ts.map