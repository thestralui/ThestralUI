type Options = boolean | {
    key?: string;
    delay?: number;
};
export declare function inspectComponent(readHost: () => unknown, displayName: string | undefined, options: Options | undefined, caption: () => Promise<object>): (() => void) | undefined;
export declare function inspectStyles(node: unknown): void;
export {};
//# sourceMappingURL=inspector.d.ts.map