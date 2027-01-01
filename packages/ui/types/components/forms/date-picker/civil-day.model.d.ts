export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type CalendarBounds = {
    minimumDate?: Date;
    maximumDate?: Date;
    firstDayOfWeek?: WeekStart;
};
export declare function validDate(date?: Date | null): date is Date;
export declare function civil(year: number, month: number, day: number): Date;
export declare function atNoon(date: Date, offset?: number): Date;
export declare function dayKey(date: Date): string;
export declare function pad(n: number): string;
export declare function parseDay(key: string): Date | null;
export declare function sameDay(a?: Date | null, b?: Date | null): boolean;
export declare function pageMonth(date: Date, delta: number): Date;
export declare function bounds({ minimumDate, maximumDate }: CalendarBounds, days?: boolean): {
    minimumDate: Date | undefined;
    maximumDate: Date | undefined;
};
export declare function limit(value: Date, { minimumDate, maximumDate }: CalendarBounds): Date;
export declare function weekStart(locale?: string, override?: WeekStart): WeekStart;
export declare function gregorian(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat | undefined;
export declare function formatDate(date: Date, locale?: string, mode?: 'date' | 'time' | 'datetime'): string;
export declare function moveDay(date: Date, key: string, start: WeekStart, rtl: boolean, shift: boolean): Date | undefined;
//# sourceMappingURL=civil-day.model.d.ts.map