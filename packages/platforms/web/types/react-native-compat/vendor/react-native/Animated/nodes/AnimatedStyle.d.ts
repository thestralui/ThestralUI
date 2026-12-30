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
declare class AnimatedStyle extends AnimatedWithChildren {
    _inputStyle: any;
    _style: any;
    constructor(style: any);
    _walkStyleAndGetValues(style: any): {};
    __getValue(): any[];
    _walkStyleAndGetAnimatedValues(style: any): {};
    __getAnimatedValue(): {};
    __attach(): void;
    __detach(): void;
    __makeNative(): void;
    __getNativeConfig(): {
        type: string;
        style: {};
    };
}
export { AnimatedStyle };
export default AnimatedStyle;
//# sourceMappingURL=AnimatedStyle.d.ts.map