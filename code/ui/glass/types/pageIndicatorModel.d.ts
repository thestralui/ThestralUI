export type PageIndicatorProps = {
    /** Show only dots, preserving the full scrub and accessibility target. */
    compact?: boolean;
    count: number;
    page: number;
    onPageChange: (page: number) => void;
    accessibilityLabel: string;
    valueText?: string;
    direction?: 'ltr' | 'rtl';
    testID?: string;
};
export declare function pageRange(count: number, page: number): {
    total: number;
    index: number;
    visible: number;
    start: number;
};
//# sourceMappingURL=pageIndicatorModel.d.ts.map