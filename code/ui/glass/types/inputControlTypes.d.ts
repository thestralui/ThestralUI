import type { TypographyRole } from '@thestralui/web/typography';
import type { StyleProp, ViewStyle } from 'react-native';
export type ControlProps<Value> = {
    typographyRole?: TypographyRole;
    label: string;
    value: Value;
    onValueChange: (value: Value) => void;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    testID?: string;
    style?: StyleProp<ViewStyle>;
};
export type NumericControlProps = ControlProps<number> & {
    min?: number;
    max?: number;
    step?: number;
};
export type SystemTextFieldProps = Omit<ControlProps<string>, 'typographyRole' | 'direction'> & {
    placeholder?: string;
    secureTextEntry?: boolean;
    autoFocus?: boolean;
    caretHidden?: boolean;
    autoCorrect?: boolean;
};
export type { SystemPickerOption, SystemPickerProps } from './systemPickerTypes.js';
export type { SystemSegmentedControlProps } from './systemSegmentedControlTypes.js';
export type { SystemDatePickerProps } from './systemDatePickerTypes.js';
export type { SystemSliderProps } from './systemSliderTypes.js';
export type { SystemStepperProps } from './systemStepperTypes.js';
export type { SystemToggleProps } from './systemToggleTypes.js';
export type { SystemColorWellProps } from './systemColorWellTypes.js';
//# sourceMappingURL=inputControlTypes.d.ts.map