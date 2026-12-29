/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 */
import type { PressResponderConfig } from '../pressable-hook/index.js';
import * as React from 'react';
import type { ViewProps } from '../../rendering/View/index.js';
import type { HoverEventsConfig } from '../useHover/index.js';
export type StateCallbackType = {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
};
type ViewStyleProp = ViewProps['style'];
declare const PressableComponent: React.NamedExoticComponent<Omit<ViewProps, "children" | "style"> & {
    children?: React.ReactNode | ((state: StateCallbackType) => React.ReactNode);
    delayLongPress?: number | null;
    delayPressIn?: number | null;
    delayPressOut?: number | null;
    disabled?: boolean | null;
    onHoverIn?: HoverEventsConfig['onHoverStart'];
    onHoverOut?: HoverEventsConfig['onHoverEnd'];
    onLayout?: ViewProps['onLayout'];
    onLongPress?: PressResponderConfig['onLongPress'];
    onPress?: PressResponderConfig['onPress'];
    onPressIn?: PressResponderConfig['onPressStart'];
    onPressMove?: PressResponderConfig['onPressMove'];
    onPressOut?: PressResponderConfig['onPressEnd'];
    style?: ViewStyleProp | ((state: StateCallbackType) => ViewStyleProp);
    /**
     * Used only for documentation or testing (e.g. snapshot testing).
     */
    testOnly_hovered?: boolean | null;
    testOnly_pressed?: boolean | null;
} & React.RefAttributes<HTMLElement>> & {
    displayName: string;
};
export { PressableComponent as Pressable };
export default PressableComponent;
//# sourceMappingURL=index.d.ts.map