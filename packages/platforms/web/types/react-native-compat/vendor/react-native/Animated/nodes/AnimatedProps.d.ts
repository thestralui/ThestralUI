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
declare class AnimatedProps extends AnimatedNode {
    _props: any;
    _callback: any;
    _animatedView: any;
    constructor(props: any, callback: any);
    __getValue(): {};
    __getAnimatedValue(): {};
    __attach(): void;
    __detach(): void;
    update(): void;
    __makeNative(): void;
    setNativeView(animatedView: any): void;
    __connectAnimatedView(): void;
    __disconnectAnimatedView(): void;
    __restoreDefaultValues(): void;
    __getNativeConfig(): {
        type: string;
        props: {};
    };
}
export { AnimatedProps };
export default AnimatedProps;
//# sourceMappingURL=AnimatedProps.d.ts.map