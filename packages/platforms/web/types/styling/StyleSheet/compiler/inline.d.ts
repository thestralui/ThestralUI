/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
type Style = Record<string, unknown>;
export declare function getLogicalProperties(): {
    PROPERTIES_FLIP: {
        [x: string]: string;
    };
    PROPERTIES_I18N: {
        [x: string]: string;
    };
    PROPERTIES_VALUE: string[];
};
/**
 * Compile simple style object to inline DOM styles.
 * No support for 'animationKeyframes', 'placeholderTextColor', 'scrollbarWidth', or 'pointerEvents'.
 */
export declare function inline(style: Style, isRTL?: boolean): Style;
export {};
//# sourceMappingURL=inline.d.ts.map