/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
import type { PropMappedValue } from './styleSchema.js';
type StyleCompat = 'legacy' | 'react-native' | 'web';
export declare function expandStyle(key: string, value: any, styleCompat: StyleCompat, target: string | undefined, isWeb: boolean): PropMappedValue;
export declare const nativeShorthandLogicals: Record<string, string[]>;
export {};
//# sourceMappingURL=expandValues.d.ts.map