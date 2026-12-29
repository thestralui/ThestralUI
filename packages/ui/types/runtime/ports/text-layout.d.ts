export declare let renderedText: (event: {
    nativeEvent: {
        lines: readonly {
            text: string;
        }[];
    };
}) => string;
export declare function bindTextLayout(host: {
    renderedText: typeof renderedText;
}): void;
//# sourceMappingURL=text-layout.d.ts.map