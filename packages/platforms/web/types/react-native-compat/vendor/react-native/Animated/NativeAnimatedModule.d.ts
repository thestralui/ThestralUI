/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
export declare const EventMapping: {};
export declare const AnimatedNodeConfig: {};
export declare const AnimatingNodeConfig: {};
export declare const SaveValueCallback: () => void;
export declare const EndCallback: () => void;
declare const NativeAnimatedNonTurboModule: {
    startOperationBatch: () => void;
    finishOperationBatch: () => void;
    createAnimatedNode: (tag: any, config: any) => void;
    updateAnimatedNodeConfig: (tag: any, config: any) => void;
    getValue: (tag: any, saveValueCallback: any) => void;
    startListeningToAnimatedNodeValue: (tag: any) => void;
    stopListeningToAnimatedNodeValue: (tag: any) => void;
    connectAnimatedNodes: (parentTag: any, childTag: any) => void;
    disconnectAnimatedNodes: (parentTag: any, childTag: any) => void;
    startAnimatingNode: (animationId: any, nodeTag: any, config: any, endCallback: any) => void;
    stopAnimation: (animationId: any) => void;
    setAnimatedNodeValue: (nodeTag: any, value: any) => void;
    setAnimatedNodeOffset: (nodeTag: any, offset: any) => void;
    flattenAnimatedNodeOffset: (nodeTag: any) => void;
    extractAnimatedNodeOffset: (nodeTag: any) => void;
    connectAnimatedNodeToView: (nodeTag: any, viewTag: any) => void;
    disconnectAnimatedNodeFromView: (nodeTag: any, viewTag: any) => void;
    restoreDefaultValues: (nodeTag: any) => void;
    dropAnimatedNode: (tag: any) => void;
    addAnimatedEventToView: (viewTag: any, eventName: any, eventMapping: any) => void;
    removeAnimatedEventFromView: (viewTag: any, eventName: any, animatedNodeTag: any) => void;
    addListener: (eventName: any) => void;
    removeListeners: (count: any) => void;
    queueAndExecuteBatchedOperations: (operationsAndArgs: any) => void;
};
export { NativeAnimatedNonTurboModule };
export default NativeAnimatedNonTurboModule;
//# sourceMappingURL=NativeAnimatedModule.d.ts.map