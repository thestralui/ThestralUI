'use client'
import { useRef, useState, type ReactElement } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { DrawnControlSymbol } from '../../media/icon/drawn-control-symbol'
import { ScrollView } from '../../layout/scroll-view'
import { revealChoice } from '../select/reveal-choice'
import { minimumControlSize } from '../../overlays/presentation/presentation-metrics'
import type { Edit } from '../../control.types'
import {
  atNoon,
  bounds,
  civil,
  dayKey,
  gregorian,
  limit,
  moveDay,
  pageMonth,
  sameDay,
  weekStart,
  type CalendarBounds,
} from './civil-day.model'

type Props = Pick<
  Edit,
  'direction' | 'locale' | 'label' | 'testID' | 'disabled' | 'readOnly' | 'typographyRole'
> &
  CalendarBounds & {
    value: Date | null
    end?: Date | null
    onValueChange: (date: Date) => void
    system?: boolean
  }

const defaultRowHeight = minimumControlSize + 4

export function MonthGrid(props: Props) {
  const { value, end, locale, label, disabled, readOnly, testID } = props
  const direction = useDirection(props.direction)
  const rtl = direction === 'rtl'
  const first = weekStart(locale, props.firstDayOfWeek)
  const range = bounds(props, true)
  const ready = useDidFinishSSR()
  const [today] = useState(() => new Date())
  const [cursor, setCursor] = useState(() => atNoon(value ?? today))
  const [panel, setPanel] = useState<'months' | 'years'>()
  const [width, setWidth] = useState<number>()
  const [rowHeight, setRowHeight] = useState(defaultRowHeight)
  const focus = useRef<ThestralUIElement>(null)
  const list = useRef<ScrollView>(null)
  const moving = useRef(false)
  const date = limit(cursor, range)
  const year = date.getFullYear()
  const month = date.getMonth()
  const decade = Math.floor(year / 10) * 10
  const monthStart = civil(year, month, 1)
  const offset = (monthStart.getDay() - first + 7) % 7
  const type = useControlTypography(props.typographyRole ?? 'body')
  const heading = useControlTypography('label')
  const large = useAccessibleLayout()
  const crowded =
    large ||
    (width != null &&
      width > 0 &&
      width < 7 * (isWeb ? Math.max(32, type.token.size * 2) : minimumControlSize))
  // Dynamic Type can make a day taller than the minimum touch target.
  const visibleRows = Math.max(2, Math.round((defaultRowHeight * 5) / rowHeight))
  const dayGap = props.system && width && width >= minimumControlSize * 7 + 24 ? 4 : 0
  const diameter = Math.min(
    minimumControlSize - 4,
    width ? Math.floor((width - 6 * dayGap) / 7) - 2 : minimumControlSize
  )
  const previous = useLeafMessage('date.previousMonth', 'Previous month')
  const next = useLeafMessage('date.nextMonth', 'Next month')
  const chooseMonth = useLeafMessage('date.chooseMonth', 'Choose month')
  const chooseYear = useLeafMessage('date.chooseYear', 'Choose year')
  const startLabel = useLeafMessage('calendar.start', 'Start date')
  const endLabel = useLeafMessage('calendar.end', 'End date')
  const through = useLeafMessage('calendar.through', '{start} through {end}', {
    start: startLabel,
    end: endLabel,
  })
  const numbers = numberFormat({ useGrouping: false }, locale)
  const full = gregorian(locale, { dateStyle: 'full' })
  const names = gregorian(locale, { month: 'long' })
  const short = gregorian(locale, { weekday: 'short' })
  const spoken = gregorian(locale, { weekday: 'long' })
  const selected = value && dayKey(value)
  useIsomorphicLayoutEffect(() => {
    if (selected && value) setCursor(atNoon(value))
  }, [selected])
  useIsomorphicLayoutEffect(() => {
    if (moving.current) focus.current?.focus()
    moving.current = false
  }, [cursor, panel])
  const focusDay = useEvent((day: Date) => {
    moving.current = true
    setCursor(day)
    setPanel(undefined)
  })
  function header(
    title: string,
    text: string | ReactElement,
    press: () => void,
    locked = false
  ) {
    return (
      <PresentationButton
        disabled={disabled || locked}
        opacity={locked ? 0.4 : 1}
        aria-label={title}
        accessibilityLabel={title}
        minWidth={minimumControlSize}
        backgroundColor="transparent hover:background-hover press:background-press"
        paddingHorizontal={6}
        onPress={press}
      >
        {typeof text === 'string' ? (
          <Text {...heading.text} color="color" textAlign="center">
            {text}
          </Text>
        ) : (
          text
        )}
      </PresentationButton>
    )
  }
  function arrow(sign: number) {
    const target = limit(
      pageMonth(date, sign * (panel === 'years' ? 120 : panel === 'months' ? 12 : 1)),
      range
    )
    const title = panel
      ? numbers.format(target.getFullYear())
      : sign < 0
        ? previous
        : next
    return header(
      title,
      <DrawnControlSymbol name={sign < 0 !== rtl ? 'left' : 'right'} />,
      () => setCursor(target),
      target.getFullYear() === year && target.getMonth() === month
    )
  }
  function cell(day: Date) {
    const key = dayKey(day)
    const active = sameDay(day, date)
    const start = sameDay(day, value)
    const finish = sameDay(day, end)
    const middle = !!(value && end && day > atNoon(value) && day < atNoon(end))
    const marked = !!(start || finish)
    const current = ready && sameDay(day, today)
    const locked = disabled || limit(day, range) !== day
    const text = full?.format(day) ?? key
    const title = [
      text,
      end !== undefined && start && startLabel,
      finish && endLabel,
      middle && through,
    ]
      .filter(Boolean)
      .join(', ')
    const number = numbers.format(day.getDate())
    const caption = (
      <Text
        {...type.text}
        dir="auto"
        textAlign="center"
        color={marked ? 'background' : 'color'}
      >
        {crowded
          ? (short?.format(day) ?? day.toDateString().slice(0, 3)) + ' ' + number
          : number}
      </Text>
    )
    const button = (
      <PresentationButton
        key={key}
        ref={active ? focus : undefined}
        testID={testID && testID + '-' + key}
        data-day={key}
        aria-label={title}
        accessibilityLabel={title}
        aria-current={current ? 'date' : undefined}
        aria-pressed={marked || middle}
        accessibilityState={{ selected: marked || middle, disabled: locked || readOnly }}
        tabIndex={active ? 0 : -1}
        disabled={locked}
        opacity={locked ? 0.38 : 1}
        minWidth={0}
        alignSelf="stretch"
        minHeight={minimumControlSize}
        borderRadius={8}
        borderWidth={crowded && current && !marked ? 1 : 0}
        borderColor="color"
        backgroundColor={
          crowded && marked
            ? 'color'
            : middle || marked
              ? crowded
                ? 'color/15'
                : 'transparent'
              : 'transparent hover:background-hover press:background-press'
        }
        onFocus={() => {
          if (!active) setCursor(day)
        }}
        onKeyDown={(event) => {
          const target = moveDay(day, event.key, first, rtl, event.shiftKey)
          if (!target) return
          event.preventDefault()
          focusDay(atNoon(limit(target, range)))
        }}
        onPress={() => {
          if (!locked && !readOnly) {
            setCursor(day)
            props.onValueChange(day)
          }
        }}
      >
        {!crowded && (marked || current) ? (
          <View
            width={diameter}
            height={diameter}
            borderRadius={diameter / 2}
            borderWidth={marked ? 0 : 1}
            borderColor="color"
            backgroundColor={marked ? 'color' : 'transparent'}
            justifyContent="center"
            alignItems="center"
            pointerEvents="none"
          >
            {caption}
          </View>
        ) : (
          caption
        )}
      </PresentationButton>
    )
    if (!crowded) {
      return (
        <View key={key} position="relative" flex={1} minWidth={0}>
          {(middle || (marked && value && end && !sameDay(value, end))) && (
            <View
              pointerEvents="none"
              position="absolute"
              alignSelf={start ? 'flex-end' : 'flex-start'}
              width={middle ? '100%' : '50%'}
              top={(minimumControlSize - diameter) / 2}
              height={diameter}
              backgroundColor="color/15"
            />
          )}
          {button}
        </View>
      )
    }
    return (
      <View
        key={key}
        paddingBottom={4}
        onLayout={
          active
            ? ({ nativeEvent: { layout } }) => {
                if (layout.height > 0) setRowHeight(layout.height)
                revealChoice(list, layout)
              }
            : undefined
        }
      >
        {button}
      </View>
    )
  }
  const dayCells = Array.from({ length: 42 }, (_, i) => {
    const day = atNoon(monthStart, i - offset)
    return day.getMonth() === month ? (
      cell(day)
    ) : crowded ? null : (
      <View flex={1} minHeight={minimumControlSize} key={i} />
    )
  })
  const monthName = names?.format(date) ?? numbers.format(month + 1)
  return (
    <View
      role="group"
      aria-label={label}
      direction={direction}
      gap={4}
      width="100%"
      maxWidth={480}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View flexDirection="row" alignItems="center" justifyContent="space-between">
        {arrow(-1)}
        <View flexShrink={1} flexDirection="row" flexWrap="wrap" justifyContent="center">
          {header(chooseMonth + ', ' + monthName, monthName, () =>
            setPanel(panel === 'months' ? undefined : 'months')
          )}
          {header(chooseYear + ', ' + numbers.format(year), numbers.format(year), () =>
            setPanel(panel === 'years' ? undefined : 'years')
          )}
        </View>
        {arrow(1)}
      </View>
      {panel ? (
        <View flexDirection="row" flexWrap="wrap">
          {Array.from({ length: panel === 'years' ? 10 : 12 }, (_, i) => {
            const target = pageMonth(
              date,
              panel === 'years' ? (decade + i - year) * 12 : i - month
            )
            const candidate = limit(target, range)
            const text =
              panel === 'years'
                ? numbers.format(decade + i)
                : (names?.format(target) ?? numbers.format(i + 1))
            const locked =
              target.getFullYear() !== candidate.getFullYear() ||
              (panel === 'months' && target.getMonth() !== candidate.getMonth())
            return (
              <View key={i} width={large ? '100%' : '33.333%'}>
                {header(text, text, () => focusDay(candidate), locked)}
              </View>
            )
          })}
        </View>
      ) : crowded ? (
        <ScrollView
          ref={list}
          height={rowHeight * visibleRows}
          flexShrink={0}
          nestedScrollEnabled
        >
          {dayCells}
        </ScrollView>
      ) : (
        <>
          <View flexDirection="row" gap={dayGap}>
            {Array.from({ length: 7 }, (_, i) => {
              const day = atNoon(monthStart, i - offset)
              return (
                <Text
                  key={i}
                  {...heading.text}
                  flex={1}
                  textAlign="center"
                  color="color"
                  aria-label={spoken?.format(day)}
                  accessibilityLabel={spoken?.format(day)}
                >
                  {short?.format(day) ?? day.toDateString().slice(0, 3)}
                </Text>
              )
            })}
          </View>
          {Array.from({ length: 6 }, (_, row) => (
            <View key={row} flexDirection="row" gap={dayGap}>
              {dayCells.slice(row * 7, row * 7 + 7)}
            </View>
          ))}
        </>
      )}
    </View>
  )
}
