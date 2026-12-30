import type { ColorTokens, UnionableString } from '../../../styling/types/types.js';
import type { Variable } from '@thestralui/core/style/config/schema';
import type { TextStyle } from '../../../styling/types/native/index.js';
export declare const useCurrentColor: (colorProp: ColorProp) => any;
export type ColorProp = UnionableString | Variable | ColorTokens | TextStyle['color'] | undefined;
//# sourceMappingURL=use-current-color.d.ts.map