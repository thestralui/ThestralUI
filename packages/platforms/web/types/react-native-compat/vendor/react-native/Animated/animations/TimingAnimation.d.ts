/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
import { Animation } from './Animation.js';
declare class TimingAnimation extends Animation {
    _startTime: any;
    _fromValue: any;
    _toValue: any;
    _duration: any;
    _delay: any;
    _easing: any;
    _onUpdate: any;
    _animationFrame: any;
    _timeout: any;
    _useNativeDriver: any;
    _platformConfig: any;
    constructor(config: any);
    __getNativeAnimationConfig(): {
        type: string;
        frames: any[];
        toValue: any;
        iterations: any;
        platformConfig: any;
    };
    start(fromValue: any, onUpdate: any, onEnd: any, previousAnimation: any, animatedValue: any): void;
    onUpdate(): void;
    stop(): void;
}
export { TimingAnimation };
export default TimingAnimation;
//# sourceMappingURL=TimingAnimation.d.ts.map