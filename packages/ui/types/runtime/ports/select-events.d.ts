import type { ComponentRef, MouseEvent } from 'react';
export declare let observeSelectPointer: (trackOpening: (event: MouseEvent['nativeEvent']) => void, mouseUp: (event: MouseEvent['nativeEvent']) => void) => () => void;
export declare let isEditableComboBox: (host: unknown) => boolean | undefined;
export declare let hasSelectFocus: (host: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>) => boolean;
export declare let focusSelectOption: (host: ComponentRef<'span'>) => void;
export declare let triggerContains: (trigger: unknown, target: unknown) => boolean;
export declare let restoreTriggerFocus: (trigger: unknown) => void;
export declare let selectLabelledBy: (reference: unknown, id: string | undefined) => string | undefined;
export declare let focusActiveOption: (viewport: ComponentRef<'span'> | null, fallback: ComponentRef<'span'> | null | undefined) => void;
export declare function bindSelectEvents(host: {
    observeSelectPointer: typeof observeSelectPointer;
    isEditableComboBox: typeof isEditableComboBox;
    hasSelectFocus: typeof hasSelectFocus;
    focusSelectOption: typeof focusSelectOption;
    triggerContains: typeof triggerContains;
    restoreTriggerFocus: typeof restoreTriggerFocus;
    selectLabelledBy: typeof selectLabelledBy;
    focusActiveOption: typeof focusActiveOption;
}): void;
//# sourceMappingURL=select-events.d.ts.map