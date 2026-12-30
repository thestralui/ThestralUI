import React from 'react';
import type { PressableProps, ViewProps } from '../../../styling/types/native/index.js';
import type { CheckedState } from './checkbox.model.js';
export type { CheckedState } from './checkbox.model.js';
type CheckboxBaseProps = Omit<ViewProps, 'onFocus' | 'onBlur'> & Pick<PressableProps, 'onPress'>;
export type CheckboxExtraProps = {
    children?: React.ReactNode;
    id?: string;
    disabled?: boolean;
    checked?: CheckedState;
    defaultChecked?: CheckedState;
    required?: boolean;
    /**
     *
     * @param checked Either boolean or "indeterminate" which is meant to allow for a third state that means "neither", usually indicated by a minus sign.
     */
    onCheckedChange?(checked: CheckedState): void;
    labelledBy?: string;
    form?: string;
    name?: string;
    value?: string;
};
export type CheckboxProps = CheckboxBaseProps & CheckboxExtraProps;
type CheckboxBehaviorProps = CheckboxExtraProps & {
    onPress?: PressableProps['onPress'];
};
export declare function useCheckbox<R, P extends CheckboxBehaviorProps>(props: P, [checked, setChecked]: [
    CheckedState,
    React.Dispatch<React.SetStateAction<CheckedState>>
], ref: React.Ref<R> | undefined): {
    bubbleInput: React.JSX.Element | null;
    checkboxRef: (node: R | null) => (() => void) | undefined;
    checkboxProps: {
        accessible?: true | undefined;
        disabled?: boolean | undefined;
        'aria-disabled'?: boolean | undefined;
        accessibilityLabel?: string | undefined;
        role: "checkbox";
        'aria-labelledby': string | undefined;
        'aria-checked': "mixed" | boolean;
        'aria-required'?: boolean | undefined;
    } & Omit<P, "disabled" | "labelledBy" | "name" | "onCheckedChange" | "required" | "value"> & {
        type?: string | undefined;
        value?: string | undefined;
        'data-state'?: string | undefined;
        'data-disabled'?: string | undefined;
        disabled?: boolean | undefined;
        onKeyDown?: import("../../../styling/composeEventHandlers.js").EventHandler<React.KeyboardEvent<HTMLButtonElement>> | undefined;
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
    };
};
//# sourceMappingURL=use-checkbox.d.ts.map