'use client'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { Frame, controlElements as html } from '../input/input-controls'
import { sameDay } from './civil-day.model'
import { editField, editLocal, fieldText } from './date-picker.model'
import type { SystemDatePickerProps } from './system-date-picker.types'
import { SystemDatePicker } from './system-date-picker'

export function DateHost(
  props: SystemDatePickerProps & { missing: () => void; locale?: string }
) {
  const {
    mode = 'date',
    value,
    presentation,
    label,
    testID,
    disabled,
    minimumDate,
    maximumDate,
  } = props
  const inline = presentation === 'inline' && mode !== 'time'
  const inputMode = inline ? 'time' : mode
  const bound = (d?: Date) =>
    d && (inputMode !== 'time' || sameDay(d, value)) ? fieldText(d, inputMode) : undefined
  return (
    <>
      {inline && (
        <SystemDatePicker
          {...props}
          mode="date"
          onValueChange={(day) => {
            const result = editLocal(value, props, day)
            if (result) props.onValueChange(result)
            else props.missing()
          }}
        />
      )}
      {(!inline || mode === 'datetime') && (
        <Frame {...props}>
          <html.input
            lang={props.locale}
            aria-label={label}
            disabled={disabled}
            data-testid={inline && testID ? testID + '-time' : testID}
            type={inputMode === 'datetime' ? 'datetime-local' : inputMode}
            className="field"
            value={fieldText(value, inputMode)}
            min={bound(minimumDate)}
            max={bound(maximumDate)}
            onChange={(event) => {
              const raw = fieldValue(event)
              if (!raw) return
              const result = editField(raw, value, inputMode, props)
              if (result) props.onValueChange(result)
              else props.missing()
            }}
          />
        </Frame>
      )}
    </>
  )
}
