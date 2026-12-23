export type TabHosts = {
    bottomAccessory: boolean;
    split: typeof import('react-native-screens/experimental').Split;
};
export declare function getTabHosts(): TabHosts | undefined;
export declare function SystemScrollContent({ children, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    minimumBottomInset?: number;
}): import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
export declare function SystemSplitContent({ children }: {
    children: React.ReactElement;
}): import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
//# sourceMappingURL=tabHosts.d.ts.map