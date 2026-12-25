import * as React from 'react';
import type { GestureResponderEvent, PressableProps, ViewInstance, ViewProps } from '@thestralui/react-native-types';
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
        role: import("@thestralui/react-native-types").Role;
        accessibilityState: {
            selected?: boolean | undefined;
            busy?: boolean | undefined;
            expanded?: boolean | undefined;
            checked: boolean;
            disabled: boolean;
        };
        accessibilityHint: string | undefined;
        accessibilityActions: readonly Readonly<{
            name: import("@thestralui/react-native-types").AccessibilityActionName | string;
            label?: string | undefined;
        }>[] | undefined;
        onAccessibilityAction: ((event: import("@thestralui/react-native-types").AccessibilityActionEvent) => unknown) | undefined;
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
        accessibilityState?: undefined;
        accessibilityHint?: undefined;
        accessibilityActions?: undefined;
        onAccessibilityAction?: undefined;
        accessibilityValue?: undefined;
        accessibilityLabelledBy?: undefined;
        accessibilityLabel?: undefined;
        'aria-disabled'?: undefined;
        role: import("@thestralui/react-native-types").Role;
        'aria-checked': boolean;
        'aria-required'?: boolean | undefined;
        tabIndex?: -1 | 0 | undefined;
        'data-state'?: string | undefined;
        'data-disabled'?: string | undefined;
        disabled?: boolean | undefined;
        'aria-labelledby': string | undefined;
        onPress: import("@thestralui/helpers").EventHandler<Readonly<Omit<Readonly<{
            bubbles: boolean | undefined;
            cancelable: boolean | undefined;
            currentTarget: number | import("@thestralui/react-native-types").HostInstance;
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
                changedTouches: ReadonlyArray<import("@thestralui/react-native-types").NativeTouchEvent>;
                force?: number | undefined;
                identifier: number;
                locationX: number;
                locationY: number;
                pageX: number;
                pageY: number;
                target: number | undefined;
                timestamp: number;
                touches: ReadonlyArray<import("@thestralui/react-native-types").NativeTouchEvent>;
            }>;
            persist: () => void;
            target: (number | undefined) | import("@thestralui/react-native-types").HostInstance;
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
//# sourceMappingURL=useSwitch.d.ts.map