/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import * as React from 'react';
import type { PlatformMethods } from '../types';
declare const Text: React.ForwardRefExoticComponent<{
    accessibilityRole?: 'button' | 'header' | 'heading' | 'label' | 'link' | 'listitem' | 'none' | 'text';
    dir?: 'auto' | 'ltr' | 'rtl';
    lang?: string;
    numberOfLines?: number | null;
    onPress?: (e: any) => void;
    selectable?: boolean;
    style?: import("../types").GenericStyleProp<import("./types").TextStyle> | undefined;
    testID?: string | null;
} & Omit<import("../View").ViewProps, "accessibilityRole" | "dir" | "style"> & React.RefAttributes<HTMLElement & PlatformMethods>> & {
    displayName: string;
};
export { Text };
export default Text;
