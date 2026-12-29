import { NavigationScreens } from '../navigation-stack/navigation-layout.js';
export declare function getTabHosts(screens?: React.ContextType<typeof NavigationScreens>): {
    split: {
        Host: import("react").ComponentClass<{
            preferredDisplayMode: 'oneBesideSecondary' | 'secondaryOnly';
            preferredSplitBehavior: 'tile';
            primaryBackgroundStyle: 'sidebar';
            primaryEdge: 'trailing' | 'leading';
            topColumnForCollapsing: 'secondary';
        } & {
            children: NonNullable<import("react").ReactNode>;
        }, any> | import("react").FunctionComponent<{
            preferredDisplayMode: 'oneBesideSecondary' | 'secondaryOnly';
            preferredSplitBehavior: 'tile';
            primaryBackgroundStyle: 'sidebar';
            primaryEdge: 'trailing' | 'leading';
            topColumnForCollapsing: 'secondary';
        } & {
            children: NonNullable<import("react").ReactNode>;
        }>;
        Column: import("react").ComponentClass<object & {
            children: NonNullable<import("react").ReactNode>;
        }, any> | import("react").FunctionComponent<object & {
            children: NonNullable<import("react").ReactNode>;
        }>;
    } | undefined;
    bottomAccessory: boolean;
} | undefined;
export declare function SystemScrollContent({ children, avoidTabAccessory, minimumBottomInset, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    minimumBottomInset?: number;
}): import("react").JSX.Element;
export declare function SystemSplitContent({ children }: {
    children: React.ReactElement;
}): import("react").JSX.Element;
//# sourceMappingURL=tab-hosts.native.d.ts.map