/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
declare class Animation {
    __active: any;
    __isInteraction: any;
    __nativeId: any;
    __onEnd: any;
    __iterations: any;
    start(fromValue: any, onUpdate: any, onEnd: any, previousAnimation: any, animatedValue: any): void;
    stop(): void;
    __getNativeAnimationConfig(): void;
    __debouncedOnEnd(result: any): void;
    __startNativeAnimation(animatedValue: any): void;
}
export { Animation };
export default Animation;
//# sourceMappingURL=Animation.d.ts.map