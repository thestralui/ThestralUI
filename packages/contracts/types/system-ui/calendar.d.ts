export type CalendarConfiguration = {
    revision: number;
    label: string;
    locale: string;
    firstDay: number;
    min?: string;
    max?: string;
    start?: string;
    end?: string;
    range: boolean;
    enabled: boolean;
    readOnly: boolean;
    dark: boolean;
    emptyLabel: string;
    selectLabel: string;
};
export type CalendarViewProps = {
    configuration: CalendarConfiguration;
    onIntrinsicSize(event: {
        nativeEvent: {
            height: number;
        };
    }): void;
    onDay(event: {
        nativeEvent: {
            revision: number;
            day: string;
        };
    }): void;
    style: {
        height: number;
        alignSelf: 'stretch';
    };
    testID?: string;
};
export type RangeDialog = {
    openRange(configuration: CalendarConfiguration): Promise<{
        revision: number;
        cancelled: true;
    } | {
        revision: number;
        start: string;
        end: string;
    }>;
    dismissRange(revision: number): void;
};
//# sourceMappingURL=calendar.d.ts.map