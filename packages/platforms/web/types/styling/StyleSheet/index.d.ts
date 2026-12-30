/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { GenericStyleProp } from '../../rendering/dom/types.js';
type Style = Record<string, unknown>;
type StyleProps = [string, Style | null];
type Options = {
    writingDirection: 'ltr' | 'rtl';
};
declare function create<const T extends {
    [K in keyof T]: object | null | undefined;
}>(styles: T): T;
declare function compose<T, U>(style1: T, style2: U): T | U | [T, U];
export declare function flatten<T extends object = Style>(style: GenericStyleProp<T>): Partial<T> & Style;
export declare function flatten(...styles: unknown[]): Style;
declare function getSheet(): {
    id: string;
    textContent: string;
};
declare function resolveStyle(styles: GenericStyleProp<object>, options?: Options): StyleProps;
export declare const StyleSheet: typeof resolveStyle & {
    absoluteFill: {
        position: 'absolute';
        left: number;
        right: number;
        top: number;
        bottom: number;
    };
    absoluteFillObject: {
        position: 'absolute';
        left: number;
        right: number;
        top: number;
        bottom: number;
    };
    create: typeof create;
    compose: typeof compose;
    flatten: typeof flatten;
    getSheet: typeof getSheet;
    hairlineWidth: number;
};
export type IStyleSheet = typeof StyleSheet;
export {};
//# sourceMappingURL=index.d.ts.map