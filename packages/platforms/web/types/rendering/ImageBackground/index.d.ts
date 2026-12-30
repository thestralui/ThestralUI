/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import * as React from 'react';
import type { ImageProps } from '../Image/index.js';
import { Image } from '../Image/index.js';
import type { ViewProps } from '../View/index.js';
/**
 * Very simple drop-in replacement for <Image> which supports nesting views.
 */
declare const ImageBackground: React.ForwardRefExoticComponent<{
    blurRadius?: number;
    defaultSource?: import("../Image/types.js").Source;
    draggable?: boolean;
    onError?: (e: any) => void;
    onLayout?: (e: any) => void;
    onLoad?: (e: any) => void;
    onLoadEnd?: (e: any) => void;
    onLoadStart?: (e: any) => void;
    onProgress?: (e: any) => void;
    resizeMode?: import("../Image/types.js").ResizeMode;
    source?: import("../Image/types.js").Source;
    style?: import("../types.js").GenericStyleProp<import("../Image/types.js").ImageStyle> | undefined;
} & {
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
    onLayout?: (e: import("../types.js").LayoutEvent) => void;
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
    style?: import("../types.js").GenericStyleProp<import("../View/types.js").ViewStyle> | undefined;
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
} & import("../View/types.js").AccessibilityProps & {
    imageRef?: React.ComponentPropsWithRef<typeof Image>['ref'];
    imageStyle?: ImageProps['style'];
    style?: ViewProps['style'];
} & React.RefAttributes<HTMLElement & import("../types.js").PlatformMethods>> & {
    displayName: string;
};
export { ImageBackground };
export default ImageBackground;
//# sourceMappingURL=index.d.ts.map