/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
import { AnimatedInterpolation } from './AnimatedInterpolation.js';
import { AnimatedWithChildren } from './AnimatedWithChildren.js';
declare class AnimatedMultiplication extends AnimatedWithChildren {
    _a: any;
    _b: any;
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
export { AnimatedMultiplication };
export default AnimatedMultiplication;
//# sourceMappingURL=AnimatedMultiplication.d.ts.map