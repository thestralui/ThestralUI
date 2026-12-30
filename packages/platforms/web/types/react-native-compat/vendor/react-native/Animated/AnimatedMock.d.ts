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
import { AnimatedInterpolation } from './nodes/AnimatedInterpolation.js';
import { AnimatedNode } from './nodes/AnimatedNode.js';
import { AnimatedValue } from './nodes/AnimatedValue.js';
import { AnimatedValueXY } from './nodes/AnimatedValueXY.js';
import { createAnimatedComponent } from './createAnimatedComponent.js';
import { AnimatedColor } from './nodes/AnimatedColor.js';
declare const spring: (value: any, config: any) => {
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
    start: (callback: any) => void;
};
declare const timing: (value: any, config: any) => {
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
    start: (callback: any) => void;
};
declare const decay: (value: any, config: any) => {
    start: () => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
};
declare const sequence: (animations: any) => {
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
    start: (callback: any) => void;
};
declare const parallel: (animations: any, config: any) => {
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
    start: (callback: any) => void;
};
declare const delay: (time: any) => {
    start: () => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
};
declare const stagger: (time: any, animations: any) => {
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
    start: (callback: any) => void;
};
declare const loop: (animation: any, { iterations }?: {
    iterations?: number | undefined;
}) => {
    start: () => void;
    stop: () => void;
    reset: () => void;
    _startNativeLoop: () => void;
    _isUsingNativeDriver: () => boolean;
};
declare const AnimatedMockExports: {
    Value: typeof AnimatedValue;
    ValueXY: typeof AnimatedValueXY;
    Color: typeof AnimatedColor;
    Interpolation: typeof AnimatedInterpolation;
    Node: typeof AnimatedNode;
    decay: typeof decay;
    timing: typeof timing;
    spring: typeof spring;
    add: (a: any, b: any) => import("./nodes/AnimatedAddition.js").AnimatedAddition;
    subtract: (a: any, b: any) => import("./nodes/AnimatedSubtraction.js").AnimatedSubtraction;
    divide: (a: any, b: any) => import("./nodes/AnimatedDivision.js").AnimatedDivision;
    multiply: (a: any, b: any) => import("./nodes/AnimatedMultiplication.js").AnimatedMultiplication;
    modulo: (a: any, modulus: any) => import("./nodes/AnimatedModulo.js").AnimatedModulo;
    diffClamp: (a: any, min: any, max: any) => import("./nodes/AnimatedDiffClamp.js").AnimatedDiffClamp;
    delay: typeof delay;
    sequence: typeof sequence;
    parallel: typeof parallel;
    stagger: typeof stagger;
    loop: typeof loop;
    event: (argMapping: any, config: any) => AnimatedEvent | ((...args: any[]) => void);
    createAnimatedComponent: typeof createAnimatedComponent;
    attachNativeEvent: typeof attachNativeEvent;
    forkEvent: (event: any, listener: any) => any;
    unforkEvent: (event: any, listener: any) => void;
    Event: typeof AnimatedEvent;
};
export { AnimatedMockExports };
export { AnimatedMockExports as AnimatedMock };
export default AnimatedMockExports;
//# sourceMappingURL=AnimatedMock.d.ts.map