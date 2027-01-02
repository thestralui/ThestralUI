import type { CalendarConfiguration } from '@thestralui/contracts/system-ui/calendar'
import { useMemo, useState } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isAndroid } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { calendarHost } from '../../../runtime/ports/calendar'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import {
  dayKey,
  gregorian,
  parseDay,
  weekStart,
  type CalendarBounds,
} from '../date-picker/civil-day.model'

type NativeProps = CalendarBounds & {
  label: string
  testID?: string
  locale?: string
  disabled?: boolean
  readOnly?: boolean
  value: Date | null
  end?: Date | null
}
let revision = 0
export function nextRevision() {
  return ++revision
}

export function useCalendarConfiguration(props: NativeProps): CalendarConfiguration {
  const { minimumDate, maximumDate, label, value, end, locale, firstDayOfWeek } = props
  const selectLabel = useLeafMessage('calendar.selectDay', 'Select {date}')
  const emptyLabel = useLeafMessage('calendar.choose', 'Choose dates')
  const dark = useThemeScheme() === 'dark'
  const readOnly = !!props.readOnly && !props.disabled
  const enabled = !props.disabled && !readOnly
  const firstDay = weekStart(locale, firstDayOfWeek)
  const min = minimumDate && dayKey(minimumDate)
  const max = maximumDate && dayKey(maximumDate)
  const start = value ? dayKey(value) : undefined
  const last = end ? dayKey(end) : undefined
  const range = end !== undefined
  return useMemo(
    () => ({
      revision: nextRevision(),
      label,
      min,
      max,
      start,
      end: last,
      firstDay,
      range,
      enabled,
      readOnly,
      dark,
      selectLabel,
      emptyLabel,
      locale: gregorian(locale, {})?.resolvedOptions().locale ?? '',
    }),
    [
      label,
      min,
      max,
      start,
      last,
      firstDay,
      range,
      enabled,
      readOnly,
      dark,
      selectLabel,
      emptyLabel,
      locale,
    ]
  )
}

export function CalendarHost(
  props: NativeProps & { onValueChange: (day: Date) => void }
) {
  const configuration = useCalendarConfiguration(props)
  const [height, setHeight] = useState(isAndroid && !props.value ? 416 : 360)
  const [Host] = useState(() => calendarHost.view())
  const [lastEdit, setLastEdit] = useState(0)
  // A refused selection needs its own revision to restore the highlighted day.
  const current = useMemo(
    () => ({ ...configuration, revision: Math.max(configuration.revision, lastEdit) }),
    [configuration, lastEdit]
  )
  const onDay = useEvent(
    ({ nativeEvent: event }: { nativeEvent: { revision: number; day: string } }) => {
      if (!current.enabled || event.revision !== current.revision) return
      const day = parseDay(event.day)
      if (
        !day ||
        (current.min && event.day < current.min) ||
        (current.max && event.day > current.max)
      )
        return
      setLastEdit(nextRevision())
      props.onValueChange(day)
    }
  )
  return Host ? (
    <Host
      configuration={current}
      testID={props.testID}
      onDay={onDay}
      onIntrinsicSize={({ nativeEvent }) => {
        if (nativeEvent.height > 0) setHeight(Math.ceil(nativeEvent.height))
      }}
      style={{ height, alignSelf: 'stretch' }}
    />
  ) : null
}
