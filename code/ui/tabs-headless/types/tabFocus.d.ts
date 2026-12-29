type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function syncTabStop(host: unknown): void;
export declare function tabList(current: Target): {
    vertical: boolean;
    order(dir?: string): {
        count: number;
        index: number;
        preceding: number;
        rtl: boolean;
        focus: (target: number) => void;
    } | undefined;
} | undefined;
export {};
//# sourceMappingURL=tabFocus.d.ts.map