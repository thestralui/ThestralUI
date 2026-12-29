import type { SystemPickerProps, SystemSegmentedControlProps } from './inputControlTypes.js';
declare const inputControls: {
    readonly menu: import("react").ComponentType<any>;
    readonly wheel: import("react").ComponentType<any>;
    readonly inline: import("react").ComponentType<any>;
    readonly date: import("react").ComponentType<any>;
    readonly slider: import("react").ComponentType<any>;
    readonly stepper: import("react").ComponentType<any>;
    readonly toggle: import("react").ComponentType<any>;
    readonly color: import("react").ComponentType<any>;
};
type Size = {
    width: number;
    height: number;
};
type Value = string | number | boolean;
type Common = Pick<SystemPickerProps, 'typographyRole' | 'label' | 'disabled' | 'direction' | 'style' | 'testID'>;
export declare function InputHost<T extends Value>({ kind, common, config, change, initial, stretch, }: {
    kind: keyof typeof inputControls;
    common: Common;
    config: {
        value: T;
        options?: SystemPickerProps['options'];
        min?: number;
        max?: number;
    } & Record<string, unknown>;
    change: (value: T, sliderEventCount?: number) => void;
    initial: Size;
    stretch?: boolean;
}): import("react").JSX.Element;
export declare function SystemSegmentedControl(props: SystemSegmentedControlProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=InputControls.ios.d.ts.map