import type { SystemPickerProps } from '../select/system-picker.types.js';
export type CountryPickerProps = SystemPickerProps & {
    system: boolean;
    locale?: string;
};
export declare function countryOptions(options: CountryPickerProps['options'], names: readonly (string | undefined)[] | undefined, locale?: string): {
    value: string;
    label: string;
    shortLabel: string;
}[];
//# sourceMappingURL=country-options.d.ts.map