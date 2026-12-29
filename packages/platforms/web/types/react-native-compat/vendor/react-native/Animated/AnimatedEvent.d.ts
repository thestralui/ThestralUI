/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
export declare function attachNativeEvent(viewRef: any, eventName: any, argMapping: any): {
    detach(): void;
};
export declare class AnimatedEvent {
    _argMapping: any;
    _listeners: any[];
    _attachedEvent: any;
    __isNative: any;
    constructor(argMapping: any, config: any);
    __addListener(callback: any): void;
    __removeListener(callback: any): void;
    __attach(viewRef: any, eventName: any): void;
    __detach(viewTag: any, eventName: any): void;
    __getHandler(): (...args: any[]) => void;
    _callListeners(...args: any[]): void;
}
//# sourceMappingURL=AnimatedEvent.d.ts.map