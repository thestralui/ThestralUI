'use client'

import {
  ChoiceInput,
  listenForReset,
  useNativeControlLabel,
} from '@thestralui/web/internal-runtime'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import type { GestureReponderEvent } from '@thestralui/web'
import { composeEventHandlers } from '@thestralui/helpers'
import { useLabelContext } from '@thestralui/label'
import React, { useMemo } from 'react'
import type { PressableProps, ViewProps } from '@thestralui/react-native-types'

import { getState, isIndeterminate } from './utils'

export type CheckedState = boolean | 'indeterminate'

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
    if (isWeb && button && (button as HTMLElement).tagName === 'INPUT') {
      const input = button as unknown as HTMLInputElement
      return listenForReset(input, () => {
        if (reset) reset()
        else input.checked = checked === true
      })
    }
  })
  // We set this to true by default so that events bubble to forms without JS (SSR)
  const isFormControl =
    isWeb && (!button || props.form != null || !!button.closest?.('form'))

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
    // React Native Web's Pressable handles Enter for every role and Space
    // only for buttons. Supply checkbox behavior on non-native hosts before
    // its delegated press listener runs. DOM inputs and buttons own Space.
    if (
      !isWeb ||
      disabled ||
      !button?.addEventListener ||
      button.tagName === 'BUTTON' ||
      button.tagName === 'INPUT'
    )
      return
    let armed = false
    const resetSpace = () => {
      armed = false
    }
    const key = (event: KeyboardEvent) => {
      if (event.target !== button || event.defaultPrevented) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      event.stopPropagation()
      if (event.key !== ' ') return
      if (event.type === 'keydown') {
        if (!event.repeat) armed = true
      } else if (armed) {
        resetSpace()
        button.click()
      }
    }
    button.addEventListener('keydown', key)
    button.addEventListener('keyup', key)
    button.addEventListener('blur', resetSpace)
    return () => {
      button.removeEventListener('keydown', key)
      button.removeEventListener('keyup', key)
      button.removeEventListener('blur', resetSpace)
    }
  }, [button, disabled])

  const pending = React.useRef(checked)
  React.useLayoutEffect(() => {
    pending.current = checked
  })
  const toggle = React.useCallback(
    (event: GestureReponderEvent) => {
      if (onCheckedChange) {
        const next = isIndeterminate(pending.current) ? true : !pending.current
        pending.current = next
        setChecked(next)
        onCheckedChange(next)
      } else {
        setChecked((previous) => (isIndeterminate(previous) ? true : !previous))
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
    import('@thestralui/helpers').EventHandler<GestureReponderEvent>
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
