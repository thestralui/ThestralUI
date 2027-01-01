import { type ComponentType } from 'react';
import type { ColorPickerProps } from './color-picker.types.js';
import type { SystemColorWellProps } from './system-color-well.types.js';
export declare function SameStyleColorPicker(props: Omit<ColorPickerProps, 'native'>): import("react").JSX.Element;
export declare function ColorPickerBody({ Host, ...props }: ColorPickerProps & {
    Host?: ComponentType<SystemColorWellProps>;
}): import("react").JSX.Element;
//# sourceMappingURL=color-picker.drawn.d.ts.map