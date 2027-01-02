'use client'
import { useState, type ComponentType } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { containsTarget } from '../../../runtime/overlay/roving'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ChoiceSurface, useChoiceDraft } from '../../overlays/presentation/choice-surface'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { bounds, formatDate, limit, validDate } from './civil-day.model'
import { DateColumns } from './date-columns'
import { editLocal, minuteNow, sameInstant } from './date-picker.model'
import type { DatePickerProps } from './date-picker.types'
import { MonthGrid } from './month-grid'
import type { SystemDatePickerProps } from './system-date-picker.types'

type BodyProps = DatePickerProps & {
  Host?: ComponentType<SystemDatePickerProps & { locale?: string; missing: () => void }>
}

export function SameStyleDatePicker(props: Omit<DatePickerProps, 'native'>) {
  return <DatePickerBody {...props} />
}
export function DatePickerBody(props: BodyProps) {
  const ready = useDidFinishSSR()
  if (!ready && !validDate(props.value ?? props.defaultValue))
    return <Text aria-label={props.label}>—</Text>
  return <DateField {...props} />
}

function DateField({ Host, ...props }: BodyProps) {
  const {
    testID,
    label,
    mode = 'date',
    presentation = 'compact',
    typographyRole,
    firstDayOfWeek,
  } = props
  const locale = props.locale ?? (isWeb ? pageLanguage() : undefined)
  const direction = useDirection(props.direction)
  const type = useControlTypography(typographyRole ?? 'body')
  const [now] = useState(minuteNow)
  const [gap, setGap] = useState(false)
  const missing = useLeafMessage('date.missingTime', 'This local time does not exist')
  const range = bounds(props)
  const normalize = (date?: Date) => limit(validDate(date) ? date : now, range)
  const field = useValueField<Date, ThestralUIElement>(props, now, {
    resolve: normalize,
    equals: sameInstant,
    onAccept: () => {
      if (!Host && !isWeb) performHaptic('selection')
    },
  })
  const { disabled, readOnly, editorProps, groupProps, controlRef, onFocus, onBlur } =
    field
  const value = field.value
  const instant = value.getTime()
  useIsomorphicLayoutEffect(() => setGap(false), [instant, mode, presentation, Host])
  const large = useAccessibleLayout()
  // The browser's fixed seven-column calendar cannot wrap enlarged date numbers.
  const dateList = isWeb && Host && large && presentation === 'inline' && mode !== 'time'
  const compact = presentation === 'compact' && !Host
  const choice = useChoiceDraft(value, field.setValue, {
    equals: sameInstant,
    disabled: disabled || readOnly,
    valid: (date) => !gap && normalize(date) === date,
    onFocus: () => {
      setGap(false)
      onFocus()
    },
    onBlur,
  })
  const summary = formatDate(value, locale, mode)
  const caption = (
    <Text
      {...type.text}
      color="color"
      dir="auto"
      userSelect={readOnly ? 'text' : undefined}
    >
      {summary}
    </Text>
  )
  function edit(next: Date | null) {
    if (disabled || readOnly) return
    setGap(next == null)
    if (!next) return
    if (compact) choice.setDraft(next)
    else {
      if (!isWeb) onFocus()
      field.setValue(normalize(next))
      if (!isWeb) onBlur()
    }
  }
  const common = {
    label,
    testID,
    locale,
    direction,
    typographyRole,
    disabled,
    mode,
    presentation,
    ...range,
  }
  const editor = (
    <DrawnEditor
      {...common}
      edit={edit}
      firstDayOfWeek={firstDayOfWeek}
      value={compact ? choice.draft : value}
    />
  )
  const error = gap && (
    <Text color="color" role="alert">
      {missing}
    </Text>
  )
  return (
    <FieldBoundary>
      <View style={props.style} direction={direction} gap={8}>
        {readOnly ? (
          <View
            {...groupProps}
            aria-disabled={disabled || undefined}
            onFocus={onFocus}
            onBlur={onBlur}
            ref={controlRef}
            testID={testID}
            accessible
            tabIndex={0}
          >
            {caption}
          </View>
        ) : compact ? (
          <SameStyle>
            <ChoiceSurface
              {...choice}
              direction={direction}
              label={label}
              testID={testID}
              trigger={
                <PresentationButton
                  {...editorProps}
                  ref={controlRef}
                  testID={testID}
                  borderWidth={1}
                  borderColor="border-color"
                  paddingHorizontal={14}
                  alignSelf="flex-start"
                  aria-label={label + ', ' + summary}
                  accessibilityLabel={label + ', ' + summary}
                  onBlur={() => {
                    if (!choice.open) onBlur()
                  }}
                >
                  {caption}
                </PresentationButton>
              }
            >
              {editor}
              {error}
            </ChoiceSurface>
          </SameStyle>
        ) : (
          <View
            {...groupProps}
            aria-disabled={disabled || undefined}
            onFocus={onFocus}
            role="group"
            tabIndex={-1}
            ref={controlRef}
            testID={Host && !dateList ? undefined : testID}
            gap={8}
            onBlur={(event) => {
              if (!isWeb || !containsTarget(event.currentTarget, event.relatedTarget))
                onBlur()
            }}
          >
            {dateList && (
              <MonthGrid
                {...common}
                system
                firstDayOfWeek={firstDayOfWeek}
                value={value}
                onValueChange={(day) => edit(editLocal(value, range, day))}
              />
            )}
            {Host ? (
              (!dateList || mode === 'datetime') && (
                <Host
                  {...common}
                  mode={dateList ? 'time' : mode}
                  testID={dateList && testID ? testID + '-time' : testID}
                  value={value}
                  missing={() => setGap(true)}
                  onValueChange={edit}
                />
              )
            ) : (
              <SameStyle>{editor}</SameStyle>
            )}
            {error}
          </View>
        )}
      </View>
    </FieldBoundary>
  )
}
function DrawnEditor(
  props: DatePickerProps & { value: Date; edit: (date: Date | null) => void }
) {
  if (!useDrawnControl('SystemDatePicker', 'DatePicker')) return null
  const { mode, value, edit } = props
  return (
    <View gap={12}>
      {mode !== 'time' &&
        (props.presentation === 'wheels' ? (
          <DateColumns {...props} time={false} />
        ) : (
          <MonthGrid
            {...props}
            onValueChange={(date) => edit(editLocal(value, props, date))}
          />
        ))}
      {mode !== 'date' && <DateColumns {...props} time />}
    </View>
  )
}
