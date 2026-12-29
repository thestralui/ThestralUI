/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import { AnimatedInterpolation } from './AnimatedInterpolation';
import { AnimatedWithChildren } from './AnimatedWithChildren';
declare class AnimatedDivision extends AnimatedWithChildren {
    _a: any;
    _b: any;
    _warnedAboutDivideByZero: boolean;
    constructor(a: any, b: any);
    __makeNative(platformConfig: any): void;
    __getValue(): number;
    interpolate(config: any): AnimatedInterpolation;
    __attach(): void;
    __detach(): void;
    __getNativeConfig(): {
        type: string;
        input: any[];
    };
}
export { AnimatedDivision };
export default AnimatedDivision;
