import { useId } from 'react'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { Frame, controlElements as html } from '../input/input-controls'
import type { SystemPickerProps } from './system-picker.types'

export function PickerHost(props: SystemPickerProps & { placeholder: string }) {
  const {
    label,
    options,
    value,
    onValueChange,
    testID,
    disabled,
    presentation,
    fullWidth,
    placeholder,
  } = props
  const group = useId()
  return (
    <Frame {...props}>
      {presentation === 'inline' ? (
        <html.div
          role="radiogroup"
          className="inline-options"
          aria-label={label}
          data-testid={testID}
        >
          {options.map((option) => (
            <html.label key={option.value}>
              <html.input
                name={group}
                type="radio"
                checked={option.value === value}
                value={option.value}
                data-testid={option.testID}
                disabled={disabled || option.disabled}
                onChange={() => onValueChange(option.value)}
              />
              {option.label}
            </html.label>
          ))}
        </html.div>
      ) : (
        <html.select
          className="field"
          aria-label={label}
          data-testid={testID}
          value={value}
          disabled={disabled}
          style={{ width: fullWidth ? '100%' : undefined }}
          size={
            presentation === 'wheel'
              ? Math.max(2, Math.min(5, options.length))
              : undefined
          }
          onChange={(e) => onValueChange(fieldValue(e))}
        >
          {!value && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              data-testid={option.testID}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </html.select>
      )}
    </Frame>
  )
}
