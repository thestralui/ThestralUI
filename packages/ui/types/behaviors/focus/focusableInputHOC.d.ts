import React from 'react';
type FocusableProps = {
    id?: string;
    onChangeText?: (val: string) => void;
    value?: string;
    defaultValue?: string;
};
export declare function useFocusable({ isInput, props, ref, }: {
    isInput?: boolean;
    props: FocusableProps;
    ref?: React.Ref<any>;
}): {
    ref: (node: any) => (() => void) | undefined;
    onChangeText: (value: string) => void;
};
export {};
//# sourceMappingURL=focusableInputHOC.d.ts.map