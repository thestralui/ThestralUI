/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 * @format
 */
import * as React from 'react';
import type { ViewProps } from '../rendering/View/index.js';
import type { ResponderEvent } from '../rendering/dom/index.js';
type PressContact = ResponderEvent | (React.KeyboardEvent<HTMLElement> & {
    dispatchConfig?: undefined;
});
export type TouchableProps = ViewProps & {
    delayPressIn?: number | null;
    delayPressOut?: number | null;
    delayLongPress?: number | null;
    disabled?: boolean | null;
    onLongPress?: (event: ResponderEvent) => void;
    onPress?: (event: React.MouseEvent<HTMLElement> | KeyboardEvent) => void;
    onPressIn?: (event: PressContact) => void;
    onPressOut?: (event: PressContact) => void;
    rejectResponderTermination?: boolean;
};
export declare const TouchableOpacity: React.NamedExoticComponent<{
    children?: React.ReactNode;
    dir?: 'ltr' | 'rtl';
    focusable?: boolean | null;
    lang?: string;
    nativeID?: string | null;
    onBlur?: (e: any) => void;
    onClick?: (e: any) => void;
    onClickCapture?: (e: any) => void;
    onContextMenu?: (e: any) => void;
    onFocus?: (e: any) => void;
    onKeyDown?: (e: any) => void;
    onKeyUp?: (e: any) => void;
    onLayout?: (e: import("../rendering/types.js").LayoutEvent) => void;
    onMoveShouldSetResponder?: (e: any) => boolean;
    onMoveShouldSetResponderCapture?: (e: any) => boolean;
    onResponderEnd?: (e: any) => void;
    onResponderGrant?: (e: any) => void | boolean;
    onResponderMove?: (e: any) => void;
    onResponderReject?: (e: any) => void;
    onResponderRelease?: (e: any) => void;
    onResponderStart?: (e: any) => void;
    onResponderTerminate?: (e: any) => void;
    onResponderTerminationRequest?: (e: any) => boolean;
    onScrollShouldSetResponder?: (e: any) => boolean;
    onScrollShouldSetResponderCapture?: (e: any) => boolean;
    onSelectionChangeShouldSetResponder?: (e: any) => boolean;
    onSelectionChangeShouldSetResponderCapture?: (e: any) => boolean;
    onStartShouldSetResponder?: (e: any) => boolean;
    onStartShouldSetResponderCapture?: (e: any) => boolean;
    pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
    style?: import("../rendering/types.js").GenericStyleProp<import("../rendering/View/types.js").ViewStyle> | undefined;
    testID?: string | null;
    dataSet?: object | null;
    onMouseDown?: (e: any) => void;
    onMouseEnter?: (e: any) => void;
    onMouseLeave?: (e: any) => void;
    onMouseMove?: (e: any) => void;
    onMouseOver?: (e: any) => void;
    onMouseOut?: (e: any) => void;
    onMouseUp?: (e: any) => void;
    onScroll?: (e: any) => void;
    onTouchCancel?: (e: any) => void;
    onTouchCancelCapture?: (e: any) => void;
    onTouchEnd?: (e: any) => void;
    onTouchEndCapture?: (e: any) => void;
    onTouchMove?: (e: any) => void;
    onTouchMoveCapture?: (e: any) => void;
    onTouchStart?: (e: any) => void;
    onTouchStartCapture?: (e: any) => void;
    onWheel?: (e: any) => void;
    href?: string | null;
    hrefAttrs?: {
        download?: boolean | null;
        rel?: string | null;
        target?: string | null;
    } | null;
} & import("../rendering/View/types.js").AccessibilityProps & {
    delayPressIn?: number | null;
    delayPressOut?: number | null;
    delayLongPress?: number | null;
    disabled?: boolean | null;
    onLongPress?: (event: ResponderEvent) => void;
    onPress?: (event: React.MouseEvent<HTMLElement> | KeyboardEvent) => void;
    onPressIn?: (event: PressContact) => void;
    onPressOut?: (event: PressContact) => void;
    rejectResponderTermination?: boolean;
} & {
    activeOpacity?: number;
} & React.RefAttributes<HTMLElement>> & {
    displayName: string;
    Mixin: {};
};
export {};
//# sourceMappingURL=TouchableOpacity.d.ts.map