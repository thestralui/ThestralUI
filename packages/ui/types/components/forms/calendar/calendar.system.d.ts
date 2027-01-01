import type { CalendarConfiguration } from '@thestralui/contracts/system-ui/calendar';
import { type CalendarBounds } from '../date-picker/civil-day.model.js';
type NativeProps = CalendarBounds & {
    label: string;
    testID?: string;
    locale?: string;
    disabled?: boolean;
    readOnly?: boolean;
    value: Date | null;
    end?: Date | null;
};
export declare function nextRevision(): number;
export declare function useCalendarConfiguration(props: NativeProps): CalendarConfiguration;
export declare function CalendarHost(props: NativeProps & {
    onValueChange: (day: Date) => void;
}): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=calendar.system.d.ts.map