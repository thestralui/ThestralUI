import { useRef, useState, type ComponentRef } from 'react'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent, useGet } from '../../../runtime/event'
import type { Edit, Value } from '../../control.types'
import type { Input } from '../input/input.skin'
import { defaultFieldControl, useFieldControl } from './field-context'
import { useControlFocus } from './use-control-focus'

type Binding<T> = Value<T> & Partial<Edit>
type Options<T> = {
  /** Input registers its own focus target. Only a value editor supplies form validity. */
  input?: 'value' | 'draft'
  /** Project the stored value onto the current options or bounds without reporting an edit. */
  resolve?: (value: T) => T
  onAccept?: (value: T) => void
  equals?: (a: T, b: T) => boolean
}

function joinIds(first?: string, second?: string) {
  if (!first || !second) return first || second
  return [...new Set((first + ' ' + second).split(/\s+/))].join(' ')
}

/** One submitted value, independent of any drafts or nested host editors. */
export function useValueField<T, Target = ComponentRef<typeof Input>>(
  props: Binding<T>,
  empty: T,
  { input, resolve, onAccept, equals = Object.is }: Options<T> = {}
) {
  const field = useFieldControl()
  const { ariaProps, registerControl } = field
  const id = props.id ?? ariaProps.id
  const disabled = !!props.disabled || field.disabled
  const readOnly = !!props.readOnly
  const controlled = props.value !== undefined
  const [stored, request] = useControllableState<T>({
    prop: props.value,
    defaultProp: props.defaultValue === undefined ? empty : props.defaultValue,
    preventUpdate: disabled || readOnly,
    notifyOnEdit: true,
    onChange: props.onValueChange,
  })
  const value = resolve ? resolve(stored) : stored
  const accepted = useRef(value)
  // Only deduplicate within one event. A controlled owner may commit the same
  // proposal in a later render, after this event's microtasks have drained.
  const pending = useRef<{ value: T } | undefined>(undefined)
  const lastProposal = useRef<{ value: T } | undefined>(undefined)
  const controlRef = useRef<Target>(null)
  const focusRef = useControlFocus(controlRef, input ? undefined : id, disabled)
  const getProps = useGet(props)
  const isDisabled = useGet(disabled)
  // Field checks DOM eligibility while synchronizing disabled state. A disabled
  // host cannot describe validity and would keep its own inherited lock alive.
  const [inputRef] = useState(() => ({
    get current() {
      return isDisabled() ? null : controlRef.current
    },
  }))
  const { name } = props
  useIsomorphicLayoutEffect(
    () =>
      registerControl({
        id,
        name,
        controlRef: focusRef,
        inputRef: input === 'value' ? inputRef : undefined,
        getValue: () => accepted.current,
        get disabled() {
          return !!getProps().disabled
        },
        get required() {
          return !!getProps().required
        },
      }),
    [id, name, registerControl, focusRef, input, inputRef, getProps]
  )

  const reportDisabled = useEvent(field.onDisabledChange)
  useIsomorphicLayoutEffect(() => {
    reportDisabled(!!props.disabled)
  }, [props.disabled, reportDisabled])
  useIsomorphicLayoutEffect(
    () => () => {
      if (getProps().disabled) reportDisabled(false)
    },
    [getProps, reportDisabled]
  )

  const publish = useEvent((next: T) => {
    accepted.current = next
    field.onChange(next)
    onAccept?.(next)
  })
  useIsomorphicLayoutEffect(() => {
    if (equals(accepted.current, value)) return
    const proposal = lastProposal.current
    lastProposal.current = undefined
    pending.current = undefined
    if (proposal && equals(proposal.value, value)) publish(value)
    else accepted.current = value
  }, [equals, value, publish])

  const setValue = useEvent((next: T) => {
    if (
      disabled ||
      readOnly ||
      equals(pending.current ? pending.current.value : accepted.current, next)
    )
      return
    if (controlled) {
      const proposal = { value: next }
      pending.current = proposal
      lastProposal.current = proposal
      request(next)
      queueMicrotask(() => {
        if (pending.current === proposal) pending.current = undefined
      })
    } else {
      publish(next)
      request(next)
    }
  })

  const focused = useRef(false)
  const onFocus = useEvent(() => {
    if (disabled || focused.current) return
    focused.current = true
    field.onFocus()
    props.onFocus?.()
  })
  const onBlur = useEvent(() => {
    if (!focused.current) return
    focused.current = false
    field.onBlur(accepted.current)
    props.onBlur?.()
  })
  useIsomorphicLayoutEffect(() => {
    if (disabled) onBlur()
  }, [disabled, onBlur])

  const groupProps = {
    ...field.dataProps,
    id,
    'aria-invalid': ariaProps['aria-invalid'] ?? props['aria-invalid'],
    'aria-labelledby': joinIds(props['aria-labelledby'], ariaProps['aria-labelledby']),
    'aria-describedby': joinIds(props['aria-describedby'], ariaProps['aria-describedby']),
    ...(isWeb
      ? { 'aria-label': props.label, accessibilityHint: undefined }
      : {
          accessibilityLabel: props.label ?? ariaProps.accessibilityLabel,
          accessibilityHint: ariaProps.accessibilityHint,
          accessibilityState: disabled ? { disabled } : undefined,
        }),
  }
  const editorProps = {
    ...groupProps,
    name: field.name ?? name,
    disabled,
    readOnly,
    required: props.required,
    onFocus,
    onBlur,
  }
  return {
    value,
    setValue,
    controlRef,
    groupProps,
    editorProps,
    onFocus,
    onBlur,
    disabled,
    readOnly,
    inField: field !== defaultFieldControl,
  }
}
