export declare let openCrumbMenu: (container: React.ComponentRef<'div'>, last: boolean, dismiss: () => void) => () => void;
export declare let restoreCrumbFocus: (container: React.ComponentRef<'div'> | null) => void;
export declare let crumbMenu: (origin: React.SyntheticEvent['target']) => {
    link(): (() => void) | undefined;
    order(): {
        count: number;
        index: number;
        focus(index: number): void;
    };
} | undefined;
export declare function bindBreadcrumbFocus(host: {
    openCrumbMenu: typeof openCrumbMenu;
    restoreCrumbFocus: typeof restoreCrumbFocus;
    crumbMenu: typeof crumbMenu;
}): void;
//# sourceMappingURL=breadcrumb-focus.d.ts.map