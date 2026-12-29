import { type ReactElement } from 'react';
import type { GestureResponderEvent, InputProps, InputValue } from './controlInput.js';
export type HostProps = Pick<InputProps, 'style' | 'onLayout' | 'testID' | 'ref' | 'pointerEvents'> & {
    configuration: object;
    onInputSlide?: (event: GestureResponderEvent & {
        nativeEvent: {
            phase: 'start' | 'move' | 'end';
            position: number;
            slideID: string;
        };
    }) => void;
    onInputSize: (event: {
        nativeEvent: {
            height: number;
            width?: number;
        };
    }) => void;
    onInputChange: (event: GestureResponderEvent & {
        nativeEvent: {
            value: InputValue;
            previousValue?: string;
            stepContext?: string;
            inputID?: string;
            checkboxID?: string;
            checkboxEventCount?: number;
            sliderID?: string;
            sliderEventCount?: number;
        };
    }) => void;
};
/** Shared by the composable UI primitives, which must not import their skins. */
export declare function bindControlInput(inputHosts: Record<InputProps['component'], React.ComponentType<HostProps>>, inputKind: (component: InputProps['component'], android: boolean) => string, isAndroid: () => boolean, useColorScheme: () => string | null | undefined, processColor: (color: NonNullable<InputProps['accentColor']>) => unknown): ({ component, accentColor, ref, onLayout, style, layoutProps, hostProps, pointerEvents, onChange: listener, onSlide, onPress, ...props }: InputProps) => ReactElement | null;
//# sourceMappingURL=controlInputFrame.d.ts.map