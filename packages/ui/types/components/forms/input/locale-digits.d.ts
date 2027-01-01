/** Decode a single code point so callers can retain offsets in the original text. */
export declare function localeDigits(locale?: string | undefined): {
    digits: string[];
    format: (value: number) => string;
    decode: (char: string) => string | undefined;
};
//# sourceMappingURL=locale-digits.d.ts.map