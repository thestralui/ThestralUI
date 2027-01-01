import type { Edit, Value } from '../../control.types.js';
import type { InputAdornments } from '../input/input-adornments.js';
import type { Decimal } from './decimal.model.js';
export type { Decimal } from './decimal.model.js';
export type NumberFieldProps = Edit & InputAdornments & Value<Decimal | null> & {
    /** Inclusive bounds in canonical ASCII decimal notation. */
    min?: Decimal;
    max?: Decimal;
    /** Limit, never a rounding instruction. Defaults to 3 or the currency's minor digits. */
    fractionDigits?: number;
    useGrouping?: boolean;
    placeholder?: string;
    /** Pass the latest message through Field.validate to block invalid draft submission. */
    onDraftErrorChange?: (message: string | null) => void;
};
export type CurrencyFieldProps = NumberFieldProps & {
    /** Three-letter ISO 4217 code. */
    currency: string;
    currencyDisplay?: 'symbol' | 'code';
};
//# sourceMappingURL=number-field.types.d.ts.map