/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { AnimatedWithChildren } from './AnimatedWithChildren.js';
declare class AnimatedValueXY extends AnimatedWithChildren {
    x: any;
    y: any;
    _listeners: {};
    constructor(valueIn: any);
    setValue(value: any): void;
    setOffset(offset: any): void;
    flattenOffset(): void;
    extractOffset(): void;
    __getValue(): {
        x: any;
        y: any;
    };
    resetAnimation(callback: any): void;
    stopAnimation(callback: any): void;
    addListener(callback: any): string;
    removeListener(id: any): void;
    removeAllListeners(): void;
    getLayout(): {
        left: any;
        top: any;
    };
    getTranslateTransform(): ({
        translateX: any;
        translateY?: undefined;
    } | {
        translateX?: undefined;
        translateY: any;
    })[];
}
export { AnimatedValueXY };
export default AnimatedValueXY;
//# sourceMappingURL=AnimatedValueXY.d.ts.map