import { type CalendarBounds } from '../date-picker/civil-day.model.js';
export type DateRange = {
    start: Date;
    end: Date;
};
export type RangeDraft = {
    start: Date | null;
    end: Date | null;
};
export declare function normalizeRange(input?: DateRange | null): DateRange | null;
export declare function sameRange(a?: RangeDraft | null, b?: RangeDraft | null): boolean;
export declare function available(draft: RangeDraft, range: CalendarBounds): draft is DateRange;
export declare function selectDay({ start, end }: RangeDraft, day: Date): RangeDraft;
//# sourceMappingURL=date-range-picker.model.d.ts.map