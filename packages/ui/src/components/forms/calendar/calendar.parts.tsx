'use client'
import { useMemo } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { containsTarget } from '../../../runtime/overlay/roving'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import {
  atNoon,
  bounds,
  formatDate,
  sameDay,
  validDate,
} from '../date-picker/civil-day.model'
import { MonthGrid } from '../date-picker/month-grid'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { CalendarHost } from './calendar.system'
import type { CalendarProps } from './calendar.types'

function normalize(date?: Date | null) {
  return validDate(date) ? atNoon(date) : null
}

export function Calendar(props: CalendarProps) {
  const {
    label,
    testID,
    firstDayOfWeek,
    value,
    defaultValue,
    typographyRole,
    loading,
    error,
  } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const locale = props.locale ?? (isWeb ? pageLanguage() : undefined)
  const type = useControlTypography(typographyRole ?? 'body')
  const loadingLabel = useLeafMessage('kit.loading', 'Loading')
  const empty = useLeafMessage(
    'calendar.choose',
    'Choose a date',
    undefined,
    props.emptyText
  )
  const ready = useDidFinishSSR()
  const {
    value: accepted,
    setValue,
    disabled,
    readOnly,
    groupProps,
    controlRef,
    onFocus,
    onBlur,
  } = useValueField<Date | null, ThestralUIElement>(
    {
      ...props,
      value: useMemo(() => (value === undefined ? undefined : normalize(value)), [value]),
      defaultValue: normalize(defaultValue),
    },
    null,
    {
      equals: sameDay,
      onAccept: () => {
        if (!system && !isWeb) performHaptic('selection')
      },
    }
  )
  const locked = disabled || !!loading || !!error
  const common = {
    ...bounds(props, true),
    firstDayOfWeek,
    label,
    locale,
    typographyRole,
    direction,
    testID,
    value: accepted,
    disabled: locked,
    readOnly,
    onValueChange(day: Date) {
      if (locked || readOnly) return
      if (!isWeb) onFocus()
      setValue(atNoon(day))
      if (!isWeb) onBlur()
    },
  }
  return (
    <FieldBoundary>
      <View
        {...groupProps}
        aria-disabled={locked || undefined}
        onFocus={onFocus}
        role="group"
        tabIndex={-1}
        ref={controlRef}
        gap={8}
        style={props.style}
        direction={direction}
        aria-busy={!!loading && !error}
        onBlur={(e) => {
          if (!isWeb || !containsTarget(e.currentTarget, e.relatedTarget)) onBlur()
        }}
      >
        <Text
          {...type.text}
          color="color"
          dir="auto"
          textAlign={direction === 'rtl' ? 'right' : 'left'}
          testID={testID && testID + '-summary'}
        >
          {accepted ? formatDate(accepted, locale) : empty}
        </Text>
        {!!(error || loading) && (
          <Text color="color" role={error ? 'alert' : 'status'}>
            {error || loadingLabel}
          </Text>
        )}
        {(ready || accepted) &&
          (system && !isWeb ? (
            <CalendarHost {...common} />
          ) : (
            <MonthGrid {...common} system={system} />
          ))}
      </View>
    </FieldBoundary>
  )
}
