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
declare class AnimatedColor extends AnimatedWithChildren {
    _listeners: {};
    r: any;
    g: any;
    b: any;
    a: any;
    nativeColor: any;
    constructor(valueIn: any, config: any);
    /**
     * Directly set the value. This will stop any animations running on the value
     * and update all the bound properties.
     */
    setValue(value: any): void;
    /**
     * Sets an offset that is applied on top of whatever value is set, whether
     * via `setValue`, an animation, or `Animated.event`. Useful for compensating
     * things like the start of a pan gesture.
     */
    setOffset(offset: any): void;
    /**
     * Merges the offset value into the base value and resets the offset to zero.
     * The final output of the value is unchanged.
     */
    flattenOffset(): void;
    /**
     * Sets the offset value to the base value, and resets the base value to
     * zero. The final output of the value is unchanged.
     */
    extractOffset(): void;
    /**
     * Adds an asynchronous listener to the value so you can observe updates from
     * animations.  This is useful because there is no way to synchronously read
     * the value because it might be driven natively.
     *
     * Returns a string that serves as an identifier for the listener.
     */
    addListener(callback: any): string;
    removeListener(id: any): void;
    removeAllListeners(): void;
    stopAnimation(callback: any): void;
    resetAnimation(callback: any): void;
    interpolate(config: any): void;
    __getValue(): any;
    __attach(): void;
    __detach(): void;
    __makeNative(platformConfig: any): void;
    __getNativeConfig(): {
        type: string;
        r: any;
        g: any;
        b: any;
        a: any;
        nativeColor: any;
    };
}
export { AnimatedColor };
export default AnimatedColor;
//# sourceMappingURL=AnimatedColor.d.ts.map