/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import { AnimatedInterpolation } from './AnimatedInterpolation.js';
import { AnimatedWithChildren } from './AnimatedWithChildren.js';
declare class AnimatedDiffClamp extends AnimatedWithChildren {
    _a: any;
    _min: any;
    _max: any;
    _value: any;
    _lastValue: any;
    constructor(a: any, min: any, max: any);
    __makeNative(platformConfig: any): void;
    interpolate(config: any): AnimatedInterpolation;
    __getValue(): any;
    __attach(): void;
    __detach(): void;
    __getNativeConfig(): {
        type: string;
        input: any;
        min: any;
        max: any;
    };
}
export { AnimatedDiffClamp };
export default AnimatedDiffClamp;
//# sourceMappingURL=AnimatedDiffClamp.d.ts.map