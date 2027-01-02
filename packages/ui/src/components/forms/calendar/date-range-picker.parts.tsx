'use client'
import { useMemo, useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { calendarHost } from '../../../runtime/ports/calendar'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ChoiceSurface, useChoiceDraft } from '../../overlays/presentation/choice-surface'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { bounds, formatDate, parseDay } from '../date-picker/civil-day.model'
import { MonthGrid } from '../date-picker/month-grid'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { nextRevision, useCalendarConfiguration } from './calendar.system'
import {
  available,
  normalizeRange,
  sameRange,
  selectDay,
  type RangeDraft,
  type DateRange,
} from './date-range-picker.model'
import { RangeEditor } from './date-range-picker.system'
import type { DateRangePickerProps } from './date-range-picker.types'

const empty: RangeDraft = { start: null, end: null }
export function DateRangePicker(props: DateRangePickerProps) {
  const {
    label,
    testID,
    firstDayOfWeek,
    typographyRole,
    clearable = true,
    loading,
    error,
    value,
    defaultValue,
  } = props
  const direction = useDirection(props.direction)
  const locale = props.locale ?? (isWeb ? pageLanguage() : undefined)
  const system = useLook(props.native)
  const type = useControlTypography(typographyRole ?? 'body')
  const range = bounds(props, true)
  const control = useMemo(
    () => (value === undefined ? undefined : normalizeRange(value)),
    [value]
  )
  const [invalid, setInvalid] = useState(
    () => !!defaultValue && !normalizeRange(defaultValue)
  )
  const {
    value: accepted,
    setValue,
    disabled,
    readOnly,
    editorProps,
    controlRef,
    onFocus,
    onBlur,
  } = useValueField<DateRange | null, ThestralUIElement>(
    { ...props, value: control, defaultValue: normalizeRange(defaultValue) },
    null,
    {
      equals: sameRange,
      onAccept: () => {
        setInvalid(false)
        if (!system && !isWeb) performHaptic('selection')
      },
    }
  )
  const locked = disabled || !!loading || !!error
  const editor = useChoiceDraft<RangeDraft>(
    accepted ?? empty,
    (draft) => {
      if (available(draft, range)) setValue(draft)
    },
    {
      equals: sameRange,
      disabled: locked,
      valid: (draft) => !readOnly && available(draft, range),
      onFocus,
      onBlur,
    }
  )
  const { draft, setDraft } = editor
  const first = useLeafMessage('calendar.start', 'Start date')
  const last = useLeafMessage('calendar.end', 'End date')
  const prompt = useLeafMessage(
    'calendar.choose',
    'Choose dates',
    undefined,
    props.emptyText
  )
  const invalidText = useLeafMessage('calendar.invalid', 'Choose an available range')
  const busy = useLeafMessage('kit.loading', 'Loading')
  const clear = useLeafMessage('kit.clear', 'Clear')
  // Each date can have a different reading direction from its translated label.
  const format = (date: Date | null) => {
    if (!date) return '—'
    const value = formatDate(date, locale)
    return direction === 'rtl' ? '\u2068' + value + '\u2069' : value
  }
  const summary = useLeafMessage('calendar.through', '{start} through {end}', {
    start: format(accepted?.start ?? null),
    end: format(accepted?.end ?? null),
  })
  const text = accepted ? summary : prompt
  const problem =
    error ||
    (loading
      ? busy
      : (value === undefined ? invalid : !!value && !control) ||
          (accepted && !available(accepted, range))
        ? invalidText
        : undefined)
  const common = { ...range, label, testID, locale, direction, firstDayOfWeek, readOnly }
  const nativeDialog = system && isAndroid && !readOnly
  const config = useCalendarConfiguration({
    ...common,
    disabled: locked,
    value: accepted?.start ?? null,
    end: accepted?.end ?? null,
  })
  const request = useRef<{ revision: number; dismiss: () => void } | undefined>(undefined)
  useIsomorphicLayoutEffect(
    () => () => {
      const pending = request.current
      request.current = undefined
      pending?.dismiss()
      if (pending) onBlur()
    },
    [config, nativeDialog, onBlur]
  )
  async function pickRange() {
    if (!nativeDialog || locked || request.current) return
    const dialog = calendarHost.dialog()
    if (!dialog) return
    const revision = nextRevision()
    request.current = { revision, dismiss: () => dialog.dismissRange(revision) }
    onFocus()
    try {
      const result = await dialog.openRange({ ...config, revision })
      if (
        request.current?.revision !== revision ||
        result.revision !== revision ||
        'cancelled' in result
      )
        return
      const next = { start: parseDay(result.start), end: parseDay(result.end) }
      if (available(next, range)) setValue(next)
    } catch {
      if (request.current?.revision === revision) setInvalid(true)
    } finally {
      if (request.current?.revision === revision) {
        request.current = undefined
        onBlur()
      }
    }
  }
  const trigger = (
    <PresentationButton
      {...editorProps}
      testID={testID}
      ref={controlRef}
      disabled={locked}
      opacity={locked ? 0.5 : 1}
      paddingHorizontal={14}
      borderWidth={1}
      borderColor="border-color"
      aria-label={label + ', ' + text}
      accessibilityLabel={label + ', ' + text}
      onBlur={() => {
        if (!editor.open && !request.current) onBlur()
      }}
      onPress={nativeDialog ? pickRange : undefined}
    >
      <Text {...type.text} color="color" dir="auto">
        {text}
      </Text>
    </PresentationButton>
  )
  return (
    <FieldBoundary>
      <View
        style={props.style}
        direction={direction}
        gap={8}
        aria-busy={!!loading && !error}
      >
        <View flexDirection="row" flexWrap="wrap" gap={8} alignItems="center">
          {nativeDialog ? (
            trigger
          ) : (
            <ChoiceSurface
              {...editor}
              onApply={readOnly ? undefined : editor.onApply}
              label={label}
              testID={testID}
              direction={direction}
              trigger={trigger}
            >
              <View gap={4}>
                <Text {...type.text} color="color" dir="auto" aria-live="polite">
                  {first + ' · ' + format(draft.start)}
                </Text>
                <Text {...type.text} color="color" dir="auto" aria-live="polite">
                  {last + ' · ' + format(draft.end)}
                </Text>
              </View>
              {system && !(isAndroid && readOnly) ? (
                <RangeEditor
                  {...common}
                  startLabel={first}
                  endLabel={last}
                  draft={draft}
                  setDraft={setDraft}
                />
              ) : (
                <MonthGrid
                  {...common}
                  typographyRole={typographyRole}
                  value={draft.start}
                  end={draft.end}
                  onValueChange={(day) =>
                    editor.updateDraft((previous) => selectDay(previous, day))
                  }
                />
              )}
              {draft.start && draft.end && !available(draft, range) && (
                <Text role="alert" color="color">
                  {invalidText}
                </Text>
              )}
            </ChoiceSurface>
          )}
          {clearable && accepted && !readOnly && (
            <PresentationButton
              disabled={locked}
              testID={testID && testID + '-clear'}
              paddingHorizontal={12}
              onPress={() => {
                if (!locked) {
                  onFocus()
                  setValue(null)
                  onBlur()
                }
              }}
            >
              <Text {...type.text} color="color">
                {clear}
              </Text>
            </PresentationButton>
          )}
        </View>
        {!!problem && (
          <Text role={loading && !error ? 'status' : 'alert'} color="color">
            {problem}
          </Text>
        )}
      </View>
    </FieldBoundary>
  )
}
