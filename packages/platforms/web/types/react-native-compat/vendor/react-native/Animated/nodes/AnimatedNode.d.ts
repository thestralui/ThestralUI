/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
declare class AnimatedNode {
    _listeners: any;
    _platformConfig: any;
    __nativeAnimatedValueListener: any;
    __attach(): void;
    __detach(): void;
    __getValue(): void;
    __getAnimatedValue(): void;
    __addChild(child: any): void;
    __removeChild(child: any): void;
    __getChildren(): never[];
    __isNative: any;
    __nativeTag: any;
    __shouldUpdateListenersForNewNativeTag: any;
    constructor();
    __makeNative(platformConfig: any): void;
    /**
     * Adds an asynchronous listener to the value so you can observe updates from
     * animations.  This is useful because there is no way to
     * synchronously read the value because it might be driven natively.
     *
     * See https://reactnative.dev/docs/animatedvalue#addlistener
     */
    addListener(callback: any): string;
    /**
     * Unregister a listener. The `id` param shall match the identifier
     * previously returned by `addListener()`.
     *
     * See https://reactnative.dev/docs/animatedvalue#removelistener
     */
    removeListener(id: any): void;
    /**
     * Remove all registered listeners.
     *
     * See https://reactnative.dev/docs/animatedvalue#removealllisteners
     */
    removeAllListeners(): void;
    hasListeners(): boolean;
    _startListeningToNativeValueUpdates(): void;
    __onAnimatedValueUpdateReceived(value: any): void;
    __callListeners(value: any): void;
    _stopListeningForNativeValueUpdates(): void;
    __getNativeTag(): any;
    __getNativeConfig(): void;
    toJSON(): void;
    __getPlatformConfig(): any;
    __setPlatformConfig(platformConfig: any): void;
}
export { AnimatedNode };
export default AnimatedNode;
//# sourceMappingURL=AnimatedNode.d.ts.map