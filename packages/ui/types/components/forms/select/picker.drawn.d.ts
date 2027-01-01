import { type ComponentType } from 'react';
import type { PickerProps } from './picker.types.js';
import type { SystemPickerProps } from './system-picker.types.js';
export declare function SameStylePicker(props: Omit<PickerProps, 'native'>): import("react").JSX.Element;
export declare function PickerBody({ Host, ...props }: PickerProps & {
    Host?: ComponentType<SystemPickerProps & {
        placeholder: string;
    }>;
}): import("react").JSX.Element;
//# sourceMappingURL=picker.drawn.d.ts.map