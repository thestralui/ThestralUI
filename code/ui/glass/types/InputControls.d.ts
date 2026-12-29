import type { ReactNode } from 'react';
import type { SystemPickerProps } from './systemPickerTypes.js';
type FrameProps = Pick<SystemPickerProps, 'style' | 'direction' | 'typographyRole'> & {
    children: ReactNode | ((scheme: 'light' | 'dark' | undefined) => ReactNode);
};
export declare function Frame({ style, direction, children, typographyRole }: FrameProps): import("react").JSX.Element;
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
export declare function controlSymbol(name: 'left' | 'right' | 'minus' | 'plus'): import("react").JSX.Element;
export {};
//# sourceMappingURL=InputControls.d.ts.map