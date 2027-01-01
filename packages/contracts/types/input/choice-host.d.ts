import type { Ref } from 'react';
export type ChoiceSnapshot = {
    revision: number;
    query: string;
    displayText: string;
    options: readonly {
        value: string;
        label: string;
        disabled?: boolean;
        testID?: string;
    }[];
    expanded: boolean;
    enabled: boolean;
    hint: string;
    label: string;
    autoFocus?: boolean;
    readOnly?: boolean;
    direction?: 'ltr' | 'rtl';
    testID?: string;
    dark: boolean;
    textEventCount: number;
};
export type ChoiceEvent = {
    revision: number;
} & ({
    kind: 'query';
    text: string;
    textEventCount: number;
} | {
    kind: 'pick';
    value: string;
} | {
    kind: 'open';
    open: boolean;
} | {
    kind: 'focus';
    focused: boolean;
} | {
    kind: 'active';
    value: string | null;
} | {
    kind: 'endReached';
    loaded: number;
});
export type ChoiceHandle = {
    focus(): void;
    blur(): void;
    getNativeRef(): object | null;
};
export type ChoiceHostProps = {
    configuration: ChoiceSnapshot;
    ref?: Ref<ChoiceHandle>;
    style: {
        flexGrow: number;
        flexShrink: number;
        minWidth: number;
        height: number;
    };
    onEmptyBackspace: (event: {
        nativeEvent: {
            revision: number;
        };
    }) => void;
    onChoice: (event: {
        nativeEvent: ChoiceEvent;
    }) => void;
};
//# sourceMappingURL=choice-host.d.ts.map