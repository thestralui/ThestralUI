import type { SystemDatePickerProps, SystemPickerProps, SystemSliderProps } from './input-control-types.js';
type Common = Pick<SystemPickerProps, 'typographyRole' | 'label' | 'disabled' | 'testID' | 'style' | 'direction'>;
type Configuration = Common & {
    kind: 'picker' | 'segments' | 'date' | 'toggle' | 'color' | 'slider' | 'stepper';
    value: string;
    options?: SystemPickerProps['options'];
    mode?: SystemDatePickerProps['mode'];
    presentation?: string;
    min?: number;
    max?: number;
    step?: number;
    showValue?: boolean;
    increaseLabel?: string;
    decreaseLabel?: string;
    androidValueText?: string;
    androidFitContent?: boolean;
    androidInlineColumns?: SystemPickerProps['androidInlineColumns'];
    inlineIndicator?: SystemPickerProps['inlineIndicator'];
    fullWidth?: boolean;
};
type InputChange = (value: string, previousValue?: string) => string | undefined;
export declare function InputHost({ style, onChange, typographyRole, ...config }: Configuration & {
    onChange: InputChange;
}): import("react").JSX.Element;
export declare function ChoiceInput({ kind, props, }: {
    kind: 'picker' | 'segments';
    props: SystemPickerProps;
}): import("react").JSX.Element;
export declare function NumericInput({ kind, props, }: {
    kind: 'stepper' | 'slider';
    props: SystemSliderProps;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=input-controls.native.d.ts.map