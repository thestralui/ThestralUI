import { type CalendarBounds } from './civil-day.model.js';
export type DateMode = 'date' | 'time' | 'datetime';
export declare function sameInstant(a: Date, b: Date): boolean;
export declare function minuteNow(): Date;
export declare function editLocal(current: Date, range: CalendarBounds, day: Date, time?: [number, number]): Date | null;
export declare function editNativeDate(current: Date, picked: Date, mode: DateMode, range: CalendarBounds): Date | null;
export declare function fieldText(date: Date, mode: DateMode): string;
export declare function editField(text: string, current: Date, mode: DateMode, range: CalendarBounds): Date | null;
//# sourceMappingURL=date-picker.model.d.ts.map