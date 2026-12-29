import type { ReactElement, Ref } from 'react';
import type { GestureResponderEvent, ViewProps } from './types/native/index.js';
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
    component: 'Select' | 'Slider' | 'SliderRange' | 'ToggleGroup' | 'ToggleGroupMultiple' | 'Switch' | 'Checkbox' | 'RadioGroup';
    accessibilityLabel?: string;
    accessibilityValue?: string;
    label?: string;
    labelledBy?: string;
    accentColor?: string;
    radioGroupID?: string;
    radioCount?: number;
    radioIndex?: number;
    onSlide?: (event: GestureResponderEvent, phase: 'start' | 'move' | 'end', position: number) => void;
    placeholder?: string;
    testID?: string;
    disabled?: boolean;
    direction?: 'ltr' | 'rtl';
    value: InputValue;
    min?: number;
    max?: number;
    step?: number;
    minStepsBetweenThumbs?: number;
    thumbLabels?: readonly string[];
    thumbs?: readonly {
        valueText?: string;
        hint?: string;
        labelledBy?: string;
    }[];
    disabledThumbs?: readonly number[];
    thumbSize?: number;
    trackHeight?: number;
    sliderThumbTint?: number;
    sliderTrackTint?: number;
    sliderActiveTint?: number;
    orientation?: 'horizontal' | 'vertical';
    fullWidth?: boolean;
    allowDeselect?: boolean;
    options?: readonly InputOption[];
    onPress?: (event: GestureResponderEvent) => void;
    /** Array controls report the normalized value proposed to their owner. */
    onChange?: (value: InputValue, propose?: (value: string) => void) => void;
    ref?: Ref<any>;
    onLayout?: (event: any) => void;
    style?: unknown;
    /** Public frame constraints. Never include these in the native configuration. */
    layoutProps?: object;
    /** Host-only accessibility and responder props must stay out of the serialized configuration. */
    hostProps?: ViewProps;
    pointerEvents?: ViewProps['pointerEvents'];
};
export declare let ControlInput: (_props: InputProps) => ReactElement | null;
export type { GestureResponderEvent };
export declare function bindControlInputHost(hosts: {
    ControlInput: typeof ControlInput;
}): void;
//# sourceMappingURL=controlInput.d.ts.map