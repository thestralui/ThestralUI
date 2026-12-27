/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { GenericStyleProp } from '../types.js';
type Style = Record<string, unknown>;
type StyleProps = [string, Style | null];
type Options = {
    writingDirection: 'ltr' | 'rtl';
};
declare function create<const T extends {
    [K in keyof T]: object | null | undefined;
}>(styles: T): T;
declare const absoluteFillObject: {
    position: 'absolute';
    left: number;
    right: number;
    top: number;
    bottom: number;
};
declare const absoluteFill: {
    position: 'absolute';
    left: number;
    right: number;
    top: number;
    bottom: number;
};
declare function compose<T, U>(style1: T, style2: U): T | U | [T, U];
export declare function flatten<T extends object = Style>(style: GenericStyleProp<T>): Partial<T> & Style;
export declare function flatten(...styles: unknown[]): Style;
declare function getSheet(): {
    id: string;
    textContent: string;
};
export declare function StyleSheet(styles: GenericStyleProp<object>, options?: Options): StyleProps;
export declare namespace StyleSheet {
    export { absoluteFill };
    export { absoluteFillObject };
    export { create };
    export { compose };
    export { flatten };
    export { getSheet };
    export var hairlineWidth: number;
}
export type IStyleSheet = typeof StyleSheet;
export {};
//# sourceMappingURL=index.d.ts.map