/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
import { Animation } from './Animation.js';
declare class DecayAnimation extends Animation {
    _startTime: any;
    _lastValue: any;
    _fromValue: any;
    _deceleration: any;
    _velocity: any;
    _onUpdate: any;
    _animationFrame: any;
    _useNativeDriver: any;
    constructor(config: any);
    __getNativeAnimationConfig(): {
        type: string;
        deceleration: any;
        velocity: any;
        iterations: any;
    };
    start(fromValue: any, onUpdate: any, onEnd: any, previousAnimation: any, animatedValue: any): void;
    onUpdate(): void;
    stop(): void;
}
export { DecayAnimation };
export default DecayAnimation;
//# sourceMappingURL=DecayAnimation.d.ts.map