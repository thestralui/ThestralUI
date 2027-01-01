export type Decimal = string;
type Options = {
    locale?: string;
    min?: Decimal;
    max?: Decimal;
    useGrouping?: boolean;
    fractionDigits?: number;
    currency?: string;
    currencyDisplay?: 'symbol' | 'code';
};
type Digits = {
    digits: string[];
    decode: (char: string) => string | undefined;
};
type Draft = {
    error: null;
    value: Decimal | null;
} | {
    error: 'invalid' | 'incomplete' | 'range' | 'precision';
};
export declare function normalizeDecimal(value: Decimal): Decimal | undefined;
/** Compare canonical values without losing a minor unit beyond Number's precision. */
export declare function compareDecimal(a: Decimal, b: Decimal): number;
export declare function decimalModel(options: Options, digits: Digits): {
    prefix: string;
    suffix: string;
    valid: boolean;
    fractionDigits: number;
    allowNegative: boolean;
    parse: (input: string) => Draft;
    format: (value: Decimal | null) => string;
    editable: (value: Decimal | null) => string;
    toggleSign(text: string): string;
};
export {};
//# sourceMappingURL=decimal.model.d.ts.map