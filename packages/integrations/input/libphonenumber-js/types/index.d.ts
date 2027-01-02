import { type CountryCode } from 'libphonenumber-js/min';
export type PhoneCountry = CountryCode;
declare function format(country: CountryCode, input: string): {
    country: CountryCode;
    text: string;
    national: string;
    value: string;
} | undefined;
export declare const phoneRules: {
    defaultCountry: CountryCode;
    options: {
        value: CountryCode;
        label: string;
    }[];
    format: typeof format;
};
export {};
//# sourceMappingURL=index.d.ts.map