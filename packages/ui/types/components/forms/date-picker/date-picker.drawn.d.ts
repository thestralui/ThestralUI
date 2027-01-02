import { type ComponentType } from 'react';
import type { DatePickerProps } from './date-picker.types.js';
import type { SystemDatePickerProps } from './system-date-picker.types.js';
type BodyProps = DatePickerProps & {
    Host?: ComponentType<SystemDatePickerProps & {
        locale?: string;
        missing: () => void;
    }>;
};
export declare function SameStyleDatePicker(props: Omit<DatePickerProps, 'native'>): import("react").JSX.Element;
export declare function DatePickerBody(props: BodyProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=date-picker.drawn.d.ts.map