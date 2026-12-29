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
declare class AnimatedWithChildren extends AnimatedNode {
    _children: any;
    constructor();
    __makeNative(platformConfig: any): void;
    __addChild(child: any): void;
    __removeChild(child: any): void;
    __getChildren(): any;
    __callListeners(value: any): void;
}
export { AnimatedWithChildren };
export default AnimatedWithChildren;
//# sourceMappingURL=AnimatedWithChildren.d.ts.map