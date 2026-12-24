import type { ReactElement, Ref } from 'react';
type InputOption = {
    value: string;
    label: string;
    disabled?: boolean;
    testID?: string;
    group?: number;
    groupLabel?: string;
};
export type InputValue = string | number | boolean;
export type InputProps = {
    component: 'Select' | 'Slider' | 'SliderRange' | 'ToggleGroup' | 'ToggleGroupMultiple' | 'Switch' | 'Checkbox' | 'RadioGroup' | 'ListItem' | 'Progress';
    label?: string;
    labelledBy?: string;
    placeholder?: string;
    testID?: string;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    value: InputValue;
    min?: number;
    max?: number;
    step?: number;
    minStepsBetweenThumbs?: number;
    orientation?: 'horizontal' | 'vertical';
    fullWidth?: boolean;
    allowDeselect?: boolean;
    options?: readonly InputOption[];
    /** Array controls report the normalized value proposed to their owner. */
    onChange?: (value: InputValue, propose?: (value: string) => void) => void;
    ref?: Ref<any>;
    onLayout?: (event: any) => void;
    style?: unknown;
    pointerEvents?: 'none';
};
export declare function ControlInput(_props: InputProps): ReactElement | null;
export {};
//# sourceMappingURL=controlInput.d.ts.map