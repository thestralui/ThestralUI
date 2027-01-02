import type { ComponentType } from 'react'
import type {
  CalendarViewProps,
  RangeDialog,
} from '@thestralui/contracts/system-ui/calendar'

type Hosts = {
  view: () => ComponentType<CalendarViewProps> | undefined
  dialog: () => RangeDialog | undefined
}
export let calendarHost: Hosts
export function bindCalendar(hosts: Hosts) {
  calendarHost = hosts
}
