export declare function openCrumbMenu(container: React.ComponentRef<'div'>, last: boolean, dismiss: () => void): () => void;
export declare function restoreCrumbFocus(container: React.ComponentRef<'div'> | null): void;
export declare function crumbMenu(origin: React.SyntheticEvent['target']): {
    link(): (() => void) | undefined;
    order(): {
        count: number;
        index: number;
        focus: (index: number) => void;
    };
} | undefined;
//# sourceMappingURL=breadcrumb-focus.d.ts.map