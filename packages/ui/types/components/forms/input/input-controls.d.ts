import type { FunctionComponent, JSX, ReactNode } from 'react';
import type { SystemPickerProps } from '../select/system-picker.types.js';
type ControlTag = 'button' | 'div' | 'input' | 'label' | 'option' | 'select' | 'span' | 'strong';
type ControlData = {
    [key: `data-${string}`]: string | number | boolean | undefined;
};
type ControlElements = {
    [K in ControlTag]: FunctionComponent<JSX.IntrinsicElements[K] & ControlData>;
};
export declare const controlElements: ControlElements;
type FrameProps = Pick<SystemPickerProps, 'style' | 'direction' | 'typographyRole'> & {
    group?: JSX.IntrinsicElements['div'];
    children: ReactNode | ((scheme: 'light' | 'dark' | undefined) => ReactNode);
};
export declare function Frame({ style, direction, children, typographyRole, group }: FrameProps): JSX.Element;
export declare function common(props: {
    label: string;
    disabled?: boolean;
    testID?: string;
}): {
    'aria-label': string;
    disabled: boolean | undefined;
    'data-testid': string | undefined;
};
export declare function useCalendarSettings(direction?: 'ltr' | 'rtl'): {
    locale?: string;
    direction: 'ltr' | 'rtl';
};
export declare function useStepperLabels(label: string): {
    increase: string;
    decrease: string;
};
export declare function controlSymbol(name: 'left' | 'right' | 'minus' | 'plus'): JSX.Element;
export {};
//# sourceMappingURL=input-controls.d.ts.map