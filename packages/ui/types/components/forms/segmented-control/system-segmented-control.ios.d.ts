import type { SystemPickerProps, SystemSegmentedControlProps } from '../input/input-control-types.js';
declare const inputControls: {
    readonly menu: import("react").ComponentType<Record<string, unknown>>;
    readonly wheel: import("react").ComponentType<Record<string, unknown>>;
    readonly inline: import("react").ComponentType<Record<string, unknown>>;
    readonly date: import("react").ComponentType<Record<string, unknown>>;
    readonly slider: import("react").ComponentType<Record<string, unknown>>;
    readonly stepper: import("react").ComponentType<Record<string, unknown>>;
    readonly toggle: import("react").ComponentType<Record<string, unknown>>;
    readonly color: import("react").ComponentType<Record<string, unknown>>;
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
//# sourceMappingURL=system-segmented-control.ios.d.ts.map