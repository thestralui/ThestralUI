export declare function resolveFontSizeKey(input: string | true | null | undefined, fontSize: object | undefined, fallback: object, relativeSize: number): {
    token: string;
    missing?: {
        size: string;
        keys: string[];
    };
};
