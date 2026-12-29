/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
declare const PanResponder: {
    _initializeGestureState(gestureState: any): void;
    _updateGestureStateOnMove(gestureState: any, touchHistory: any): void;
    create(config: any): {
        panHandlers: {
            onStartShouldSetResponder(event: any): any;
            onMoveShouldSetResponder(event: any): any;
            onStartShouldSetResponderCapture(event: any): any;
            onMoveShouldSetResponderCapture(event: any): any;
            onResponderGrant(event: any): any;
            onResponderReject(event: any): void;
            onResponderRelease(event: any): void;
            onResponderStart(event: any): void;
            onResponderMove(event: any): void;
            onResponderEnd(event: any): void;
            onResponderTerminate(event: any): void;
            onResponderTerminationRequest(event: any): any;
            onClickCapture: (event: any) => void;
        };
        getInteractionHandle(): null;
    };
};
export { PanResponder };
export default PanResponder;
//# sourceMappingURL=index.d.ts.map