export declare const textAreaDefaults: {
    readonly tabIndex: 0;
    readonly minWidth: 0;
    readonly displayName: 'TextArea';
    readonly height: 'auto';
    readonly rows: 3;
};
export declare const resolveMultilineInputSize: (props: Record<string, any>, env: {
    font?: {
        size: Record<string, any>;
        lineHeight?: Record<string, any>;
    };
    fonts: Record<string, {
        size: Record<string, any>;
        lineHeight?: Record<string, any>;
    }>;
}, fontScale: number) => {
    height: number | undefined;
} | undefined;
export declare const styledBody: readonly [{
    readonly tabIndex: 0;
    readonly minWidth: 0;
    readonly name: "Input";
    readonly render: 'input';
    readonly variants: {
        readonly disabled: {
            readonly true: {};
        };
    };
}, {
    readonly isInput: true;
}];
//# sourceMappingURL=input.shared.d.ts.map