/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import type { ShadowStyles } from '../../rendering/dom/styleTypes.js';
type BoxShadowStyle = {
    shadowColor?: string | number | null;
    shadowOffset?: ShadowStyles['shadowOffset'] | null;
    shadowOpacity?: number;
    shadowRadius?: ShadowStyles['shadowRadius'];
};
type TextShadowStyle = {
    textShadowColor?: BoxShadowStyle['shadowColor'];
    textShadowOffset?: BoxShadowStyle['shadowOffset'];
    textShadowRadius?: BoxShadowStyle['shadowRadius'];
};
type CSSShadows = {
    boxShadow?: string;
    textShadow?: string;
};
type Style = Record<string, unknown> & BoxShadowStyle & TextShadowStyle & {
    boxShadow?: string | null;
    textShadow?: string | null;
};
type ProcessedStyle<T> = Partial<Omit<T, keyof BoxShadowStyle | keyof TextShadowStyle | keyof CSSShadows>> & CSSShadows;
export declare const createBoxShadowValue: (style: BoxShadowStyle) => void | string;
export declare const createTextShadowValue: (style: TextShadowStyle) => void | string;
/**
 * Preprocess styles
 */
export declare const preprocess: <T extends Style>(originalStyle: T) => ProcessedStyle<T>;
export declare const processStyle: typeof preprocess;
export {};
//# sourceMappingURL=preprocess.d.ts.map