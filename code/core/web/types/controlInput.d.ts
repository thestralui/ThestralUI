import type { ReactElement, Ref } from 'react';
type InputOption = {
    value: string;
    label: string;
    disabled?: boolean;
    testID?: string;
};
export type InputValue = string | number | boolean;
export type InputProps = {
    component: 'Select' | 'Slider' | 'Switch' | 'Checkbox' | 'RadioGroup' | 'ListItem' | 'Progress';
    label?: string;
    testID?: string;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    value: InputValue;
    min?: number;
    max?: number;
    step?: number;
    options?: readonly InputOption[];
    onChange?: (value: InputValue) => void;
    ref?: Ref<any>;
    onLayout?: (event: any) => void;
    style?: unknown;
    pointerEvents?: 'none';
};
export declare function ControlInput(_props: InputProps): ReactElement | null;
export {};
//# sourceMappingURL=controlInput.d.ts.map