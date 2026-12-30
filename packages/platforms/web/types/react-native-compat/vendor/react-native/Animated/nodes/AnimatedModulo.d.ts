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
declare class AnimatedModulo extends AnimatedWithChildren {
    _a: any;
    _modulus: any;
    constructor(a: any, modulus: any);
    __makeNative(platformConfig: any): void;
    __getValue(): number;
    interpolate(config: any): AnimatedInterpolation;
    __attach(): void;
    __detach(): void;
    __getNativeConfig(): {
        type: string;
        input: any;
        modulus: any;
    };
}
export { AnimatedModulo };
export default AnimatedModulo;
//# sourceMappingURL=AnimatedModulo.d.ts.map