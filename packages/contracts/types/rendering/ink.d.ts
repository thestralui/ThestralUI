type Points = readonly {
    x: number;
    y: number;
}[];
export type InkViewProps = {
    configuration: {
        revision: number;
        enabled: boolean;
        previewOnly: boolean;
        strokes: readonly Points[];
    };
    style: {
        width: number;
        height: number;
    };
    testID?: string;
    onComplete(event: {
        nativeEvent: {
            revision: number;
            points: Points;
        };
    }): void;
    onCancel(event: {
        nativeEvent: {
            revision: number;
            reason: 'cancel' | 'limit' | 'capture';
        };
    }): void;
};
export {};
//# sourceMappingURL=ink.d.ts.map