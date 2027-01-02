import * as React from 'react';
import type { GestureResponderEvent, PressableProps, ViewInstance, ViewProps } from '../../../styling/types/native/index.js';
type SwitchBaseProps = ViewProps & Pick<PressableProps, 'onPress'>;
export type SwitchExtraProps = {
    labeledBy?: string;
    disabled?: boolean;
    form?: string;
    name?: string;
    value?: string;
    checked?: boolean;
    defaultChecked?: boolean;
    required?: boolean;
    onCheckedChange?(checked: boolean): void;
};
export type SwitchProps = SwitchBaseProps & SwitchExtraProps;
export type SwitchState = boolean;
export declare function useSwitch<View extends ViewInstance | HTMLButtonElement, P extends SwitchProps>(props: P, [checked, setChecked]: [SwitchState, React.Dispatch<React.SetStateAction<SwitchState>>], ref: React.Ref<View>): {
    switchProps: {
        role: import("../../../styling/types/native/index.js").Role;
        accessibilityState: {
            selected?: boolean | undefined;
            busy?: boolean | undefined;
            expanded?: boolean | undefined;
            checked: boolean;
            disabled: boolean;
        };
        accessibilityHint: string | undefined;
        accessibilityActions: readonly Readonly<{
            name: import("../../../styling/types/native/index.js").AccessibilityActionName | string;
            label?: string | undefined;
        }>[] | undefined;
        onAccessibilityAction: ((event: import("../../../styling/types/native/index.js").AccessibilityActionEvent) => unknown) | undefined;
        accessibilityValue: Readonly<{
            min?: number | undefined;
            max?: number | undefined;
            now?: number | undefined;
            text?: string | undefined;
        }> | undefined;
        accessibilityLabelledBy: string | string[] | undefined;
        accessibilityLabel: string | undefined;
        'aria-checked': boolean;
        'aria-disabled': boolean;
        onPress(event?: GestureResponderEvent): void;
    };
    switchRef: React.Ref<View>;
    bubbleInput: null;
} | {
    switchProps: {
        'aria-disabled'?: undefined;
        readonly accessibilityLabel?: undefined;
        readonly accessibilityState?: undefined;
        accessibilityHint?: undefined;
        accessibilityActions?: undefined;
        onAccessibilityAction?: undefined;
        accessibilityValue?: undefined;
        accessibilityLabelledBy?: undefined;
        role: import("../../../styling/types/native/index.js").Role;
        'aria-checked': boolean;
        'aria-required'?: boolean | undefined;
        tabIndex?: -1 | 0 | undefined;
        'data-state'?: string | undefined;
        'data-disabled'?: string | undefined;
        disabled?: boolean | undefined;
        'aria-labelledby': string | undefined;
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
    switchRef: (node: View) => (() => void) | undefined;
    /**
     * insert as a sibling of your switch (should not be inside the switch)
     */
    bubbleInput: React.JSX.Element | null;
};
export {};
//# sourceMappingURL=use-switch.d.ts.map