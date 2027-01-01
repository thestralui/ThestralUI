import type { ComponentRef, FocusEvent } from 'react'
import { useWebRef } from '../../../hooks/element/useWebRef'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useGet } from '../../../runtime/event'
import { containsTarget } from '../../../runtime/overlay/roving'
import { useFieldControl } from '../field/field-context'
import type { ControlProps, SystemFieldProps } from './input-control-types'

function joinIds(own?: string, field?: string) {
  return own && field && own !== field ? own + ' ' + field : own || field
}

// Register one editor per controlled value, even for a calendar with a time
// field or a group of radio buttons. Form needs the typed value, not DOM text.
export function useSystemField<Value>(props: ControlProps<Value> & SystemFieldProps) {
  const field = useFieldControl()
  const { ariaProps, registerControl } = field
  const { ref, composedRef } = useWebRef<ComponentRef<'span'>>()
  const getValue = useGet(props.value)
  const id = props.id ?? ariaProps.id
  useIsomorphicLayoutEffect(() => {
    if (!ariaProps.id) return
    return registerControl({ id, controlRef: ref, getValue, disabled: props.disabled })
  }, [ariaProps.id, id, registerControl, ref, getValue, props.disabled])

  const aria = {
    'aria-label': props.label,
    'aria-labelledby': joinIds(props['aria-labelledby'], ariaProps['aria-labelledby']),
    'aria-describedby': joinIds(props['aria-describedby'], ariaProps['aria-describedby']),
    'aria-invalid': ariaProps['aria-invalid'] ?? props['aria-invalid'],
  }
  const disabled = field.disabled || props.disabled
  const widget = {
    ...aria,
    ...field.dataProps,
    id,
    'data-testid': props.testID,
    ref: composedRef,
    onFocus: field.onFocus,
    onBlur(event: FocusEvent<ComponentRef<'span'>>) {
      if (!containsTarget(event.currentTarget, event.relatedTarget))
        field.onBlur(getValue())
    },
  }
  return {
    disabled,
    onValueChange(value: Value) {
      field.onChange(value)
      props.onValueChange(value)
    },
    aria,
    widget,
    group: {
      ...widget,
      'aria-disabled': disabled,
      tabIndex: ariaProps.id && !disabled ? -1 : undefined,
    },
  }
}
