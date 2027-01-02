import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { View } from '../../../styling/types/native-view'
import { ChoiceWheel } from '../select/choice-wheel'
import { civil, gregorian, pageMonth } from './civil-day.model'
import { editLocal } from './date-picker.model'
import type { DatePickerProps } from './date-picker.types'

export function DateColumns(
  props: DatePickerProps & {
    value: Date
    edit: (next: Date | null) => void
    time: boolean
  }
) {
  const { value, locale, direction, testID, disabled, time, edit } = props
  const year = value.getFullYear()
  const month = value.getMonth()
  const hour = value.getHours()
  const minute = value.getMinutes()
  const large = useAccessibleLayout()
  const dayLabel = useLeafMessage('date.day', 'Day')
  const monthLabel = useLeafMessage('date.chooseMonth', 'Choose month')
  const yearLabel = useLeafMessage('date.chooseYear', 'Choose year')
  const hourLabel = useLeafMessage('date.hour', 'Hour')
  const minuteLabel = useLeafMessage('date.minute', 'Minute')
  const periodLabel = useLeafMessage('date.period', 'AM or PM')
  const format = gregorian(
    locale,
    time
      ? { hour: 'numeric', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' }
  )
  const parts = format?.formatToParts?.(value)
  const period = parts?.some((p) => p.type === 'dayPeriod')
  const digits = numberFormat({ useGrouping: false }, locale)
  const minutes = numberFormat({ minimumIntegerDigits: 2 }, locale)
  const months = gregorian(locale, { month: 'short' })
  const start = Math.max(props.minimumDate?.getFullYear() ?? 1, year - 100)
  const end = Math.min(props.maximumDate?.getFullYear() ?? 9999, year + 100)
  const setHour = (h: number, m = minute) => edit(editLocal(value, props, value, [h, m]))
  function column(
    key: string,
    label: string,
    selected: number,
    from: number,
    count: number,
    change: (n: number) => void,
    render: (n: number) => string = digits.format.bind(digits)
  ) {
    const options = Array.from({ length: count }, (_, i) => ({
      value: String(from + i),
      label: render(from + i),
    }))
    return (
      <View key={key} minWidth={0} flex={large ? undefined : 1}>
        <ChoiceWheel
          label={label}
          options={options}
          value={String(selected)}
          compact={!large}
          disabled={disabled}
          locale={locale}
          direction={direction}
          testID={testID && testID + '-' + key}
          onValueChange={(n) => change(Number(n))}
        />
      </View>
    )
  }
  const order =
    parts?.filter((p) => p.type !== 'literal').map((p) => p.type) ??
    (time ? ['hour', 'minute'] : ['year', 'month', 'day'])
  return (
    <View gap={4} direction={direction} flexDirection={large ? 'column' : 'row'}>
      {order.map((key) => {
        switch (key) {
          case 'day':
            return column(
              key,
              dayLabel,
              value.getDate(),
              1,
              civil(year, month + 1, 0).getDate(),
              (n) => edit(editLocal(value, props, civil(year, month, n)))
            )
          case 'month':
            return column(
              key,
              monthLabel,
              month,
              0,
              12,
              (n) => edit(editLocal(value, props, pageMonth(value, n - month))),
              (n) => months?.format(civil(year, n, 1)) ?? digits.format(n + 1)
            )
          case 'year':
            return column(key, yearLabel, year, start, end - start + 1, (n) =>
              edit(editLocal(value, props, pageMonth(value, (n - year) * 12)))
            )
          case 'hour':
            return column(
              key,
              hourLabel,
              period ? hour % 12 : hour,
              0,
              period ? 12 : 24,
              (n) => setHour(n + (period && hour >= 12 ? 12 : 0)),
              (n) => digits.format(period && !n ? 12 : n)
            )
          case 'minute':
            return column(
              key,
              minuteLabel,
              minute,
              0,
              60,
              (n) => setHour(hour, n),
              (n) => minutes.format(n)
            )
          case 'dayPeriod':
            return column(
              key,
              periodLabel,
              hour >= 12 ? 1 : 0,
              0,
              2,
              (n) => setHour((hour % 12) + 12 * n),
              (n) => {
                const date = new Date(value)
                date.setHours(n * 12)
                return (
                  format?.formatToParts(date).find((p) => p.type === 'dayPeriod')
                    ?.value ?? (n ? 'PM' : 'AM')
                )
              }
            )
          default:
            return null
        }
      })}
    </View>
  )
}
