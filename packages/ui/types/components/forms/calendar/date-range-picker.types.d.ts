import type { Edit, Value } from '../../control.types.js';
import type { CalendarBounds, CalendarStatus } from './calendar.types.js';
import type { DateRange } from './date-range-picker.model.js';
export type { CalendarBounds, WeekStart } from './calendar.types.js';
export type { DateRange } from './date-range-picker.model.js';
export type DateRangePickerProps = Edit & CalendarBounds & CalendarStatus & Value<DateRange | null> & {
    /** Include the action that clears both endpoints. Defaults to true. */
    clearable?: boolean;
};
//# sourceMappingURL=date-range-picker.types.d.ts.map