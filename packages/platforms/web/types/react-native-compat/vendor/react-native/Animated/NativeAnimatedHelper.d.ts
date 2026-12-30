/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
/**
 * Wrappers around NativeAnimatedModule to provide flow and autocomplete support for
 * the native module methods, and automatic queue management on Android
 */
declare const API: {
    getValue: (tag: any, saveValueCallback: any) => void;
    setWaitingForIdentifier: (id: any) => void;
    unsetWaitingForIdentifier: (id: any) => void;
    disableQueue: () => void;
    flushQueue: () => void;
    queueOperation: (fn: any, ...args: any[]) => void;
    createAnimatedNode: (tag: any, config: any) => void;
    updateAnimatedNodeConfig: (tag: any, config: any) => void;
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
    removeAnimatedEventFromView(viewTag: any, eventName: any, animatedNodeTag: any): void;
};
declare function addWhitelistedStyleProp(prop: any): void;
declare function addWhitelistedTransformProp(prop: any): void;
declare function addWhitelistedInterpolationParam(param: any): void;
declare function isSupportedColorStyleProp(prop: any): boolean;
declare function isSupportedStyleProp(prop: any): boolean;
declare function isSupportedTransformProp(prop: any): boolean;
declare function isSupportedInterpolationParam(param: any): boolean;
declare function validateTransform(configs: any): void;
declare function validateStyles(styles: any): void;
declare function validateInterpolation(config: any): void;
declare function generateNewNodeTag(): number;
declare function generateNewAnimationId(): number;
declare function assertNativeAnimatedModule(): void;
declare function shouldUseNativeDriver(config: any): any;
declare function transformDataType(value: any): any;
export { API, isSupportedColorStyleProp, isSupportedStyleProp, isSupportedTransformProp, isSupportedInterpolationParam, addWhitelistedStyleProp, addWhitelistedTransformProp, addWhitelistedInterpolationParam, validateStyles, validateTransform, validateInterpolation, generateNewNodeTag, generateNewAnimationId, assertNativeAnimatedModule, shouldUseNativeDriver, transformDataType, };
declare const NativeAnimatedHelper: {
    API: {
        getValue: (tag: any, saveValueCallback: any) => void;
        setWaitingForIdentifier: (id: any) => void;
        unsetWaitingForIdentifier: (id: any) => void;
        disableQueue: () => void;
        flushQueue: () => void;
        queueOperation: (fn: any, ...args: any[]) => void;
        createAnimatedNode: (tag: any, config: any) => void;
        updateAnimatedNodeConfig: (tag: any, config: any) => void;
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
        removeAnimatedEventFromView(viewTag: any, eventName: any, animatedNodeTag: any): void;
    };
    isSupportedColorStyleProp: typeof isSupportedColorStyleProp;
    isSupportedStyleProp: typeof isSupportedStyleProp;
    isSupportedTransformProp: typeof isSupportedTransformProp;
    isSupportedInterpolationParam: typeof isSupportedInterpolationParam;
    addWhitelistedStyleProp: typeof addWhitelistedStyleProp;
    addWhitelistedTransformProp: typeof addWhitelistedTransformProp;
    addWhitelistedInterpolationParam: typeof addWhitelistedInterpolationParam;
    validateStyles: typeof validateStyles;
    validateTransform: typeof validateTransform;
    validateInterpolation: typeof validateInterpolation;
    generateNewNodeTag: typeof generateNewNodeTag;
    generateNewAnimationId: typeof generateNewAnimationId;
    assertNativeAnimatedModule: typeof assertNativeAnimatedModule;
    shouldUseNativeDriver: typeof shouldUseNativeDriver;
    transformDataType: typeof transformDataType;
    readonly nativeEventEmitter: any;
};
export { NativeAnimatedHelper };
export default NativeAnimatedHelper;
//# sourceMappingURL=NativeAnimatedHelper.d.ts.map