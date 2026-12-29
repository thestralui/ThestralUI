import type { ControlProps } from './inputControlTypes.js';
export type SystemDatePickerProps = ControlProps<Date> & {
    mode?: 'date' | 'time' | 'datetime';
    presentation?: 'compact' | 'inline' | 'wheels';
    minimumDate?: Date;
    maximumDate?: Date;
};
//# sourceMappingURL=systemDatePickerTypes.d.ts.map