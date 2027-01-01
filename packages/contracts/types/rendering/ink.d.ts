export type InkPoints = readonly {
    x: number;
    y: number;
}[];
export type InkViewProps = {
    configuration: {
        revision: number;
        enabled: boolean;
        previewOnly: boolean;
        strokes: readonly InkPoints[];
    };
    style: {
        width: number;
        height: number;
    };
    testID?: string;
    onComplete(event: {
        nativeEvent: {
            revision: number;
            points: InkPoints;
        };
    }): void;
    onCancel(event: {
        nativeEvent: {
            revision: number;
            reason: 'cancel' | 'limit' | 'capture';
        };
    }): void;
};
//# sourceMappingURL=ink.d.ts.map