type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function disabledTabList(event: unknown): boolean;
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
export declare function activateTab(event: {
    key: string;
    currentTarget: Target;
    target: React.SyntheticEvent['target'];
}, requestSelection: () => void): boolean;
export {};
//# sourceMappingURL=tabFocus.d.ts.map