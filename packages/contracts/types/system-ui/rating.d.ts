export type RatingViewProps = {
    configuration: {
        revision: number;
        label: string;
        text: string;
        max: number;
        step: number;
        score: number;
        readOnly: boolean;
        enabled: boolean;
        direction: 'ltr' | 'rtl';
        scheme?: 'light' | 'dark';
    };
    testID?: string;
    style: {
        width: number;
        maxWidth: '100%';
        height: number;
    };
    onRatingChange(event: {
        nativeEvent: {
            revision: number;
            score: number;
        };
    }): void;
};
//# sourceMappingURL=rating.d.ts.map