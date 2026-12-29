/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import { AnimatedNode } from './AnimatedNode.js';
declare class AnimatedTracking extends AnimatedNode {
    _value: any;
    _parent: any;
    _callback: any;
    _animationConfig: any;
    _animationClass: any;
    _useNativeDriver: any;
    constructor(value: any, parent: any, animationClass: any, animationConfig: any, callback: any);
    __makeNative(): void;
    __getValue(): any;
    __attach(): void;
    __detach(): void;
    update(): void;
    __getNativeConfig(): {
        type: string;
        animationId: number;
        animationConfig: any;
        toValue: any;
        value: any;
    };
}
export { AnimatedTracking };
export default AnimatedTracking;
//# sourceMappingURL=AnimatedTracking.d.ts.map