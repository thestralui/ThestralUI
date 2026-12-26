/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * From React 16.0.0
 * @noflow
 */
export type StyleValue = string | number | boolean | null | undefined | (object & {
    __getValue?: () => StyleValue;
});
/**
 * Convert a value into the proper css writable value. The style name `name`
 * should be logical (no hyphens), as specified
 * in `CSSProperty.isUnitlessNumber`.
 *
 * @param {string} name CSS property name such as `topMargin`.
 * @param {*} value CSS property value such as `10px`.
 * @return {string} Normalized style value with dimensions applied.
 */
export declare function dangerousStyleValue(name: string, value: StyleValue, isCustomProperty: boolean): string;
//# sourceMappingURL=dangerousStyleValue.d.ts.map