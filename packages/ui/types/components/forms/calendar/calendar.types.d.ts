import type { Edit, Value } from '../../control.types.js';
import type { CalendarBounds } from '../date-picker/civil-day.model.js';
export type { CalendarBounds, WeekStart } from '../date-picker/civil-day.model.js';
export type CalendarStatus = {
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
export type CalendarProps = Edit & CalendarBounds & Value<Date | null> & CalendarStatus;
//# sourceMappingURL=calendar.types.d.ts.map