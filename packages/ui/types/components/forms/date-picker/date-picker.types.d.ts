import type { Edit, Value } from '../../control.types.js';
import type { CalendarBounds } from './civil-day.model.js';
import type { DateMode } from './date-picker.model.js';
export type { WeekStart } from './civil-day.model.js';
export type DatePickerProps = Edit & Value<Date> & CalendarBounds & {
    /** Local calendar date by default. Time edits have minute precision. */
    mode?: DateMode;
    /** Compact opens an editor. Inline and wheels accept edits immediately. */
    presentation?: 'compact' | 'inline' | 'wheels';
};
//# sourceMappingURL=date-picker.types.d.ts.map