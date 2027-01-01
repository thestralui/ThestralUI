import type { ControlProps, SystemFieldProps } from '../input/input-control-types.js';
export type SystemPickerOption = {
    disabled?: boolean;
    label: string;
    value: string;
    testID?: string;
};
export type ChoiceProps = ControlProps<string> & {
    /** Extend the choice row to its container. */
    fullWidth?: boolean;
    options: readonly SystemPickerOption[];
};
export type SystemPickerProps = ChoiceProps & SystemFieldProps & {
    presentation?: 'menu' | 'wheel' | 'inline';
    /** Maximum columns for Android inline choices. Long labels keep one column. */
    androidInlineColumns?: 1 | 2;
    /** Use a persistent radio indicator for each inline list choice. */
    inlineIndicator?: 'checkmark' | 'radio';
};
//# sourceMappingURL=system-picker.types.d.ts.map