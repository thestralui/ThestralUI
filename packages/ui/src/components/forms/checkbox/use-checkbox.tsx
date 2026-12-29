'use client'

import {
  asCheckboxInput,
  observeCheckboxKeys,
} from '../../../runtime/ports/checkbox-keys'

import { hasForm, restoreChecked } from '../../../runtime/ports/choice-owner'

import { ChoiceInput, listenForReset } from '../../../runtime/ports/choice'
import { useNativeControlLabel } from '../../../behaviors/accessibility/nativeControlLabels'
import { useComposedRefs } from '../../../runtime/refs'
import { isWeb } from '../../../runtime/environment'
import type { GestureReponderEvent } from '../../../styling/types/types'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { useLabelContext } from '../../typography/label'
import React, { useMemo } from 'react'
import type { PressableProps, ViewProps } from '../../../styling/types/native'

import { getState, isIndeterminate, nextChecked } from './checkbox.model'

import type { CheckedState } from './checkbox.model'
export type { CheckedState } from './checkbox.model'

type CheckboxBaseProps = Omit<ViewProps, 'onFocus' | 'onBlur'> &
  Pick<PressableProps, 'onPress'>

export type CheckboxExtraProps = {
  children?: React.ReactNode
  id?: string
  disabled?: boolean
  checked?: CheckedState
  defaultChecked?: CheckedState
  required?: boolean
  /**
   *
   * @param checked Either boolean or "indeterminate" which is meant to allow for a third state that means "neither", usually indicated by a minus sign.
   */
  onCheckedChange?(checked: CheckedState): void
  labelledBy?: string
  form?: string
  name?: string
  value?: string
}

export type CheckboxProps = CheckboxBaseProps & CheckboxExtraProps

type CheckboxBehaviorProps = CheckboxExtraProps & {
  onPress?: PressableProps['onPress']
}

export function useCheckbox<R, P extends CheckboxBehaviorProps>(
  props: P,
  [checked, setChecked]: [
    CheckedState,
    React.Dispatch<React.SetStateAction<CheckedState>>,
  ],
  ref: React.Ref<R> | undefined
) {
  const {
    labelledBy: ariaLabelledby,
    name,
    required,
    disabled,
    value = 'on',
    onCheckedChange,
    ...checkboxProps
  } = props
  const [button, setButton] = React.useState<HTMLButtonElement | null>(null)
  const composedRefs = useComposedRefs(ref, setButton as any)
  const activation = React.useRef(false)
  const initial = React.useRef(props.defaultChecked ?? checked)
  const reset =
    props.checked === undefined ? () => setChecked(initial.current) : undefined
  React.useLayoutEffect(() => {
    const input = isWeb && asCheckboxInput(button)
    if (input) {
      return listenForReset(input, () => {
        if (reset) reset()
        else restoreChecked(input, checked === true)
      })
    }
  })
  // We set this to true by default so that events bubble to forms without JS (SSR)
  const isFormControl = isWeb && (!button || props.form != null || hasForm(button))

  const labelId = useLabelContext(button)
  const caption = useNativeControlLabel(props.id)
  const labelledBy = ariaLabelledby || labelId

  const parentKeyDown = (props as React.HTMLProps<HTMLButtonElement>).onKeyDown

  const handleKeyDown = useMemo(
    () =>
      composeEventHandlers(parentKeyDown, (event) => {
        // According to WAI ARIA, Checkboxes don't activate on enter keypress
        if (event.key === 'Enter') event.preventDefault()
      }),
    [parentKeyDown]
  )

  React.useLayoutEffect(() => {
    if (isWeb && !disabled) return observeCheckboxKeys(button)
  }, [button, disabled])

  const pending = React.useRef(checked)
  React.useLayoutEffect(() => {
    pending.current = checked
  })
  const toggle = React.useCallback(
    (event: GestureReponderEvent) => {
      if (onCheckedChange) {
        const next = nextChecked(pending.current)
        pending.current = next
        setChecked(next)
        onCheckedChange(next)
      } else {
        setChecked(nextChecked)
      }
      if (isFormControl) {
        activation.current =
          process.env.THESTRALUI_TARGET !== 'web' ||
          !('isPropagationStopped' in event && event.isPropagationStopped())
        event.stopPropagation?.()
        queueMicrotask(() => {
          activation.current = false
        })
      }
    },
    [isFormControl, setChecked, onCheckedChange]
  )
  const handlePress = React.useCallback<
    import('../../../styling/composeEventHandlers').EventHandler<GestureReponderEvent>
  >(
    (event: GestureReponderEvent) => {
      composeEventHandlers(props.onPress, toggle)?.(event)
    },
    [props.onPress, toggle]
  )

  return {
    bubbleInput:
      isWeb && isFormControl ? (
        <ChoiceInput
          type="checkbox"
          control={button}
          form={props.form}
          activation={activation}
          reset={reset}
          name={name}
          value={value}
          checked={checked}
          required={required}
          disabled={disabled}
        />
      ) : null,
    checkboxRef: composedRefs,
    checkboxProps: {
      ...(!isWeb && { accessible: true, disabled, 'aria-disabled': disabled }),
      ...(caption && { accessibilityLabel: caption }),
      role: 'checkbox',
      'aria-labelledby': labelledBy,
      'aria-checked': isIndeterminate(checked) ? 'mixed' : checked,
      ...(isWeb && required && { 'aria-required': true }),
      ...checkboxProps,
      ...(isWeb && {
        type: 'button',
        value,
        'data-state': getState(checked),
        'data-disabled': disabled ? '' : undefined,
        disabled: disabled,
        onKeyDown: disabled ? undefined : handleKeyDown,
      }),
      onPress: disabled ? undefined : handlePress,
    } satisfies Omit<PressableProps, 'onKeyDown'> &
      Pick<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onKeyDown'>,
  }
}
