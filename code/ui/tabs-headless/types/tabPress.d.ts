type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function disabledTabList(event: unknown): boolean;
export declare function activateTab(event: {
    key: string;
    currentTarget: Target;
    target: React.SyntheticEvent['target'];
}, requestSelection: () => void): boolean;
export {};
//# sourceMappingURL=tabPress.d.ts.map