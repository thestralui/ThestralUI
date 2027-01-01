import type { ComponentType } from 'react';
import type { CalendarViewProps, RangeDialog } from '@thestralui/contracts/system-ui/calendar';
type Hosts = {
    view: () => ComponentType<CalendarViewProps> | undefined;
    dialog: () => RangeDialog | undefined;
};
export declare let calendarHost: Hosts;
export declare function bindCalendar(hosts: Hosts): void;
export {};
//# sourceMappingURL=calendar.d.ts.map