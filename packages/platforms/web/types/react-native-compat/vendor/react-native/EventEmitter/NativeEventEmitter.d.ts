/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */
/**
 * `NativeEventEmitter` is intended for use by Native Modules to emit events to
 * JavaScript listeners. If a `NativeModule` is supplied to the constructor, it
 * will be notified (via `addListener` and `removeListeners`) when the listener
 * count changes to manage "native memory".
 *
 * Currently, all native events are fired via a global `RCTDeviceEventEmitter`.
 * This means event names must be globally unique, and it means that call sites
 * can theoretically listen to `RCTDeviceEventEmitter` (although discouraged).
 */
declare class NativeEventEmitter {
    _nativeModule: any;
    constructor(nativeModule: any);
    addListener(eventType: any, listener: any, context: any): {
        remove: () => void;
    };
    /**
     * @deprecated Use `remove` on the EventSubscription from `addListener`.
     */
    removeListener(eventType: any, listener: any): void;
    emit(eventType: any, ...args: any[]): void;
    removeAllListeners(eventType: any): void;
    listenerCount(eventType: any): number;
}
export { NativeEventEmitter };
export default NativeEventEmitter;
//# sourceMappingURL=NativeEventEmitter.d.ts.map