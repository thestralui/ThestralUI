import type { TypographyRole } from '../../../styling/typography/typographyTokens.js';
import type { ViewProps } from '../../../styling/View.js';
export interface ControlSymbolProps {
    name: 'left' | 'right' | 'up' | 'down' | 'close' | 'check' | 'more' | 'plus' | 'minus';
    /** An exact frame for a fixed slot or an already scaled symbol. */
    size?: number;
    /** The nominal size of a symbol that follows text scaling. */
    baseSize?: number | TypographyRole;
    color?: ViewProps['backgroundColor'];
}
//# sourceMappingURL=control-symbol-types.d.ts.map