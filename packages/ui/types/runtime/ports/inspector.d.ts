export declare let inspectStyles: (node: unknown) => void;
export declare let inspectComponent: (readHost: () => unknown, displayName: string | undefined, options: boolean | {
    key?: string;
    delay?: number;
} | undefined, caption: () => Promise<object>) => (() => void) | undefined;
export declare function bindInspector(host: {
    inspectStyles: typeof inspectStyles;
    inspectComponent: typeof inspectComponent;
}): void;
//# sourceMappingURL=inspector.d.ts.map