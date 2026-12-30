import type { ComponentType } from 'react';
type InputControl = 'Select' | 'Slider' | 'SliderRange' | 'ToggleGroup' | 'ToggleGroupMultiple' | 'SystemToggle' | 'Checkbox' | 'RadioGroup';
export declare function createInputHosts<Props extends object>(nativeControlView: (name: InputControl) => ComponentType<Props>): {
    Select: ComponentType<Props>;
    Slider: ComponentType<Props>;
    SliderRange: ComponentType<Props>;
    ToggleGroup: ComponentType<Props>;
    ToggleGroupMultiple: ComponentType<Props>;
    Switch: ComponentType<Props>;
    Checkbox: ComponentType<Props>;
    RadioGroup: ComponentType<Props>;
};
export declare function inputKind(component: keyof ReturnType<typeof createInputHosts>, android: boolean): string;
export {};
//# sourceMappingURL=input-hosts.d.ts.map