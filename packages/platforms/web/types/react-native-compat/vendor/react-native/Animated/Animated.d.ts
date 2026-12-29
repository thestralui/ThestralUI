/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
declare const AnimatedExports: {
    Value: typeof import("./nodes/AnimatedValue").AnimatedValue;
    ValueXY: typeof import("./nodes/AnimatedValueXY").AnimatedValueXY;
    Color: typeof import("./nodes/AnimatedColor").AnimatedColor;
    Interpolation: typeof import("./nodes/AnimatedInterpolation").AnimatedInterpolation;
    Node: typeof import("./nodes/AnimatedNode").AnimatedNode;
    decay: (value: any, config: any) => {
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
    timing: (value: any, config: any) => {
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
    spring: (value: any, config: any) => {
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
    add: (a: any, b: any) => import("./nodes/AnimatedAddition").AnimatedAddition;
    subtract: (a: any, b: any) => import("./nodes/AnimatedSubtraction").AnimatedSubtraction;
    divide: (a: any, b: any) => import("./nodes/AnimatedDivision").AnimatedDivision;
    multiply: (a: any, b: any) => import("./nodes/AnimatedMultiplication").AnimatedMultiplication;
    modulo: (a: any, modulus: any) => import("./nodes/AnimatedModulo").AnimatedModulo;
    diffClamp: (a: any, min: any, max: any) => import("./nodes/AnimatedDiffClamp").AnimatedDiffClamp;
    delay: (time: any) => {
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
    sequence: (animations: any) => {
        start: (callback: any) => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => never;
        _isUsingNativeDriver: () => boolean;
    };
    parallel: (animations: any, config: any) => {
        start: (callback: any) => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => never;
        _isUsingNativeDriver: () => boolean;
    };
    stagger: (time: any, animations: any) => {
        start: (callback: any) => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => never;
        _isUsingNativeDriver: () => boolean;
    };
    loop: (animation: any, { iterations, resetBeforeIteration }?: {
        iterations?: number | undefined;
        resetBeforeIteration?: boolean | undefined;
    }) => {
        start: (callback: any) => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => never;
        _isUsingNativeDriver: () => any;
    };
    event: (argMapping: any, config: any) => import("./AnimatedEvent").AnimatedEvent | ((...args: any[]) => void);
    createAnimatedComponent: typeof import("./createAnimatedComponent").createAnimatedComponent;
    attachNativeEvent: typeof import("./AnimatedEvent").attachNativeEvent;
    forkEvent: (event: any, listener: any) => any;
    unforkEvent: (event: any, listener: any) => void;
    Event: typeof import("./AnimatedEvent").AnimatedEvent;
    FlatList: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    Image: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    ScrollView: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    SectionList: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    Text: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    View: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
} | {
    Value: typeof import("./nodes/AnimatedValue").AnimatedValue;
    ValueXY: typeof import("./nodes/AnimatedValueXY").AnimatedValueXY;
    Color: typeof import("./nodes/AnimatedColor").AnimatedColor;
    Interpolation: typeof import("./nodes/AnimatedInterpolation").AnimatedInterpolation;
    Node: typeof import("./nodes/AnimatedNode").AnimatedNode;
    decay: (value: any, config: any) => {
        start: () => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
    };
    timing: (value: any, config: any) => {
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
        start: (callback: any) => void;
    };
    spring: (value: any, config: any) => {
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
        start: (callback: any) => void;
    };
    add: (a: any, b: any) => import("./nodes/AnimatedAddition").AnimatedAddition;
    subtract: (a: any, b: any) => import("./nodes/AnimatedSubtraction").AnimatedSubtraction;
    divide: (a: any, b: any) => import("./nodes/AnimatedDivision").AnimatedDivision;
    multiply: (a: any, b: any) => import("./nodes/AnimatedMultiplication").AnimatedMultiplication;
    modulo: (a: any, modulus: any) => import("./nodes/AnimatedModulo").AnimatedModulo;
    diffClamp: (a: any, min: any, max: any) => import("./nodes/AnimatedDiffClamp").AnimatedDiffClamp;
    delay: (time: any) => {
        start: () => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
    };
    sequence: (animations: any) => {
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
        start: (callback: any) => void;
    };
    parallel: (animations: any, config: any) => {
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
        start: (callback: any) => void;
    };
    stagger: (time: any, animations: any) => {
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
        start: (callback: any) => void;
    };
    loop: (animation: any, { iterations }?: {
        iterations?: number | undefined;
    }) => {
        start: () => void;
        stop: () => void;
        reset: () => void;
        _startNativeLoop: () => void;
        _isUsingNativeDriver: () => boolean;
    };
    event: (argMapping: any, config: any) => import("./AnimatedEvent").AnimatedEvent | ((...args: any[]) => void);
    createAnimatedComponent: typeof import("./createAnimatedComponent").createAnimatedComponent;
    attachNativeEvent: typeof import("./AnimatedEvent").attachNativeEvent;
    forkEvent: (event: any, listener: any) => any;
    unforkEvent: (event: any, listener: any) => void;
    Event: typeof import("./AnimatedEvent").AnimatedEvent;
    FlatList: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    Image: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    ScrollView: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    SectionList: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    Text: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
    View: import("react").ForwardRefExoticComponent<import("react").RefAttributes<any>>;
};
export { AnimatedExports };
export default AnimatedExports;
