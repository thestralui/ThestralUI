/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
import { AnimatedWithChildren } from './AnimatedWithChildren.js';
/**
 * Very handy helper to map input ranges to output ranges with an easing
 * function and custom behavior outside of the ranges.
 */
declare function createInterpolation(config: any): (input: any) => any;
declare class AnimatedInterpolation extends AnimatedWithChildren {
    _parent: any;
    _config: any;
    _interpolation: (input: any) => any;
    static __createInterpolation: typeof createInterpolation;
    constructor(parent: any, config: any);
    __makeNative(platformConfig: any): void;
    __getValue(): any;
    interpolate(config: any): AnimatedInterpolation;
    __attach(): void;
    __detach(): void;
    __transformDataType(range: any): any;
    __getNativeConfig(): {
        inputRange: any;
        outputRange: any;
        extrapolateLeft: any;
        extrapolateRight: any;
        type: string;
    };
}
export default AnimatedInterpolation;
export { AnimatedInterpolation };
//# sourceMappingURL=AnimatedInterpolation.d.ts.map