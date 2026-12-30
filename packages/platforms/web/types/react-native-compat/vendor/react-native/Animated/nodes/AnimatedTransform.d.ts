/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import { AnimatedWithChildren } from './AnimatedWithChildren.js';
declare class AnimatedTransform extends AnimatedWithChildren {
    _transforms: any;
    constructor(transforms: any);
    __makeNative(): void;
    __getValue(): any;
    __getAnimatedValue(): any;
    __attach(): void;
    __detach(): void;
    __getNativeConfig(): {
        type: string;
        transforms: any[];
    };
}
export { AnimatedTransform };
export default AnimatedTransform;
//# sourceMappingURL=AnimatedTransform.d.ts.map