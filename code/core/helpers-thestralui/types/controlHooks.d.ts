import { type ColorTokens, type ComponentSize, type UnionableString, type Variable } from '@thestralui/web';
import type { TextStyle } from '@thestralui/react-native-types';
export declare const useCurrentColor: (colorProp: ColorProp) => any;
export type ColorProp = UnionableString | Variable | ColorTokens | TextStyle['color'] | undefined;
export declare function useControlSize(value: unknown): boolean | ComponentSize;
//# sourceMappingURL=controlHooks.d.ts.map