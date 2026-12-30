import type { ViewProps } from '../../../styling/View.js';
import type { ReactElement } from 'react';
import type { PressableProps } from '../../../styling/types/native/index.js';
interface UseRadioGroupParams {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: boolean;
    accentColor?: string;
    orientation: 'horizontal' | 'vertical';
    ref?: React.Ref<ReactElement>;
}
export declare function useRadioGroup(params: UseRadioGroupParams): {
    providerValue: {
        value: string;
        onChange: import("../../../hooks/use-controllable-state/index.js").ControllableStateSetter<string, import("../../../styling/eventDetails.js").ThestralUIChangeEventDetails>;
        required: boolean | undefined;
        disabled: boolean | undefined;
        name: string | undefined;
        native: boolean | undefined;
        accentColor: string | undefined;
        orientation: "horizontal" | "vertical";
    };
    frameAttrs: {
        role: any;
        'aria-orientation': "horizontal" | "vertical";
        'aria-required'?: boolean | undefined;
        'data-disabled': string | undefined;
    };
    rovingFocusGroupAttrs: {
        orientation: "horizontal" | "vertical";
        loop: boolean;
    };
};
interface UseRadioItemParams {
    radioGroupContext: React.Context<RadioGroupContextValue>;
    value: string;
    id?: string;
    labelledBy?: string;
    'aria-label'?: string;
    disabled?: boolean;
    ref?: any;
    onPress?: ViewProps['onPress'];
    onKeyDown?(event: RadioEvent<'onKeyDown'>): void;
    onFocus?(event: RadioEvent<'onFocus'>): void;
}
export type RadioGroupContextValue = {
    value?: string;
    disabled?: boolean;
    required?: boolean;
    onChange?: (value: string) => void;
    name?: string;
    native?: boolean;
    accentColor?: string;
    orientation?: 'horizontal' | 'vertical';
};
type RadioEvent<K extends 'onKeyDown' | 'onFocus'> = Parameters<NonNullable<ViewProps[K]>>[0] | Parameters<NonNullable<PressableProps[K]>>[0];
export declare const useRadioGroupItem: (params: UseRadioItemParams) => {
    providerValue: {
        checked: boolean;
        disabled: boolean | undefined;
    };
    checked: boolean;
    isFormControl: boolean;
    bubbleInput: import("react").JSX.Element;
    native: boolean | undefined;
    orientation: "horizontal" | "vertical" | undefined;
    frameAttrs: {
        'aria-label': string | undefined;
        'aria-labelledby': string | undefined;
        'data-state': string;
        'data-disabled': string | undefined;
        role: any;
        'aria-checked': boolean;
        'aria-required': boolean | undefined;
        disabled: boolean | undefined;
        ref: (node: any) => (() => void) | undefined;
        id: string | undefined;
        onPress: import("../../../styling/composeEventHandlers.js").EventHandler<Readonly<Omit<Readonly<{
            bubbles: boolean | undefined;
            cancelable: boolean | undefined;
            currentTarget: number | import("../../../styling/types/native/index.js").HostInstance;
            defaultPrevented: boolean | undefined;
            dispatchConfig: Readonly<{
                registrationName: string;
            }>;
            eventPhase: number | undefined;
            preventDefault: () => void;
            isDefaultPrevented: () => boolean;
            stopPropagation: () => void;
            isPropagationStopped: () => boolean;
            isTrusted: boolean | undefined;
            nativeEvent: Readonly<{
                changedTouches: ReadonlyArray<import("../../../styling/types/native/index.js").NativeTouchEvent>;
                force?: number | undefined;
                identifier: number;
                locationX: number;
                locationY: number;
                pageX: number;
                pageY: number;
                target: number | undefined;
                timestamp: number;
                touches: ReadonlyArray<import("../../../styling/types/native/index.js").NativeTouchEvent>;
            }>;
            persist: () => void;
            target: (number | undefined) | import("../../../styling/types/native/index.js").HostInstance;
            timeStamp: number;
            type: string | undefined;
        }>, "touchHistory"> & {
            touchHistory: Readonly<{
                indexOfSingleActiveTouch: number;
                mostRecentTimeStamp: number;
                numberActiveTouches: number;
                touchBank: ReadonlyArray<Readonly<{
                    touchActive: boolean;
                    startPageX: number;
                    startPageY: number;
                    startTimeStamp: number;
                    currentPageX: number;
                    currentPageY: number;
                    currentTimeStamp: number;
                    previousPageX: number;
                    previousPageY: number;
                    previousTimeStamp: number;
                }>>;
            }>;
        }>> | undefined;
        type?: string | undefined;
        value?: string | undefined;
        onKeyDown?: import("../../../styling/composeEventHandlers.js").EventHandler<RadioEvent<"onKeyDown">> | undefined;
        onFocus?: import("../../../styling/composeEventHandlers.js").EventHandler<RadioEvent<"onFocus">> | undefined;
    };
    rovingFocusGroupAttrs: {
        asChild: 'except-style';
        tabIndex: number;
        active: boolean;
    };
};
export type RadioGroupItemContextValue = {
    checked: boolean;
    disabled?: boolean;
};
type UseRadioGroupItemIndicatorParams = {
    radioGroupItemContext: React.Context<RadioGroupItemContextValue>;
    disabled?: boolean;
};
export declare function useRadioGroupItemIndicator(params: UseRadioGroupItemIndicatorParams): {
    checked: boolean;
    'data-state': string;
    'data-disabled': string | undefined;
};
export {};
//# sourceMappingURL=use-radio-group.d.ts.map