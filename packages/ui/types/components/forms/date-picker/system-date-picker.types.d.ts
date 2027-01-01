import type { ControlProps, SystemFieldProps } from '../input/input-control-types.js';
export type SystemDatePickerProps = ControlProps<Date> & SystemFieldProps & {
    mode?: 'date' | 'time' | 'datetime';
    presentation?: 'compact' | 'inline' | 'wheels';
    minimumDate?: Date;
    maximumDate?: Date;
};
//# sourceMappingURL=system-date-picker.types.d.ts.map