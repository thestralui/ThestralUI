export type PageIndicatorProps = {
    /** Show only dots, preserving the full scrub and accessibility target. */
    compact?: boolean;
    style?: import('react-native').StyleProp<import('react-native').ViewStyle>;
    /** Shape of the selected mark on a compact Android track. Defaults to a dot. */
    androidActiveShape?: 'dot' | 'pill';
    count: number;
    page: number;
    onPageChange: (page: number) => void;
    accessibilityLabel: string;
    valueText?: string;
    direction?: 'ltr' | 'rtl';
    testID?: string;
};
export * from './pageIndicatorRules.js';
//# sourceMappingURL=pageIndicatorModel.d.ts.map