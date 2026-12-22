import type { TypographyRole } from '@thestralui/web/typography';
import type { StyleProp, ViewStyle } from 'react-native';
type ControlProps<Value> = {
    typographyRole?: TypographyRole;
    label: string;
    value: Value;
    onValueChange: (value: Value) => void;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    testID?: string;
    style?: StyleProp<ViewStyle>;
};
export type SystemPickerOption = {
    disabled?: boolean;
    label: string;
    value: string;
    testID?: string;
};
export type SystemSegmentedControlProps = ControlProps<string> & {
    /** Extend the segmented bar to its container on web, as on iOS. */
    fullWidth?: boolean;
    /** Use the system label and background colors for the selected UIKit segment. */
    iosSelectionStyle?: 'standard' | 'highContrast';
    options: readonly SystemPickerOption[];
};
export type SystemPickerProps = Omit<SystemSegmentedControlProps, 'iosSelectionStyle'> & {
    presentation?: 'menu' | 'wheel' | 'inline';
    /** Maximum columns for Android inline choices. Long labels keep one column. */
    androidInlineColumns?: 1 | 2;
    /** Use a persistent radio indicator for each inline list choice. */
    inlineIndicator?: 'checkmark' | 'radio';
};
export type SystemDatePickerProps = ControlProps<Date> & {
    mode?: 'date' | 'time' | 'datetime';
    presentation?: 'compact' | 'inline' | 'wheels';
    minimumDate?: Date;
    maximumDate?: Date;
};
type NumericControlProps = ControlProps<number> & {
    min?: number;
    max?: number;
    step?: number;
};
export type SystemSliderProps = NumericControlProps & {
    /** Localized reading of the current value, including units, for the Material thumb. */
    androidValueText?: string;
};
export type SystemStepperProps = NumericControlProps & {
    showValue?: boolean;
};
export type SystemToggleProps = ControlProps<boolean>;
/** An opaque sRGB color in #rrggbb format. */
export type SystemColorWellProps = ControlProps<string> & {
    /** Size the Material button to its swatch and value in a wrapping row. */
    androidFitContent?: boolean;
};
export type SystemTextFieldProps = Omit<ControlProps<string>, 'typographyRole' | 'direction'> & {
    placeholder?: string;
    secureTextEntry?: boolean;
    autoFocus?: boolean;
    caretHidden?: boolean;
    autoCorrect?: boolean;
};
export {};
//# sourceMappingURL=inputControlTypes.d.ts.map