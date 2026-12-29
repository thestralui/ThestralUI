import type { ComponentRef } from 'react';
type TextField = ComponentRef<'input'> | ComponentRef<'textarea'>;
export declare let isTextArea: (host: TextField) => boolean;
export declare let observeSelection: (node: TextField, onSelectionChange: (event: {
    nativeEvent: {
        selection: {
            start: number;
            end: number;
        };
    };
}) => void) => () => void;
export declare let applySelection: (node: TextField | null, start: number | undefined, end: number | undefined) => void;
export declare function bindTextSelection(host: {
    isTextArea: typeof isTextArea;
    observeSelection: typeof observeSelection;
    applySelection: typeof applySelection;
}): void;
export {};
//# sourceMappingURL=text-selection.d.ts.map