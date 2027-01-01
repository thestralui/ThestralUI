import type { Edit, Value } from '../../control.types.js';
import type { InputAdornments } from '../input/input-adornments.js';
export type PhoneFieldProps<Country extends string> = Edit & Value<string> & InputAdornments & {
    /** Two-letter region for national numbers. Defaults to US. */
    defaultCountry?: Country;
    countryLabel?: string;
    onCountryChange?: (country: Country) => void;
    placeholder?: string;
};
export type PhoneDraft<Country extends string> = {
    country: Country;
    text: string;
    national: string;
    value: string;
};
export type PhoneRules<Country extends string> = {
    defaultCountry: Country;
    options: readonly {
        value: Country;
        label: string;
    }[];
    format(country: Country, input: string): PhoneDraft<Country> | undefined;
};
//# sourceMappingURL=phone-field.types.d.ts.map