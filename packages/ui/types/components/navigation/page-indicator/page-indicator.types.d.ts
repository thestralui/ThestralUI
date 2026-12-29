export type PageIndicatorProps = {
    /** Show only dots, preserving the full scrub and accessibility target. */
    compact?: boolean;
    style?: import('../../../styling/ports/native-host.js').StyleProp<import('../../../styling/ports/native-host.js').ViewStyle>;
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
export * from './page-indicator.model.js';
//# sourceMappingURL=page-indicator.types.d.ts.map