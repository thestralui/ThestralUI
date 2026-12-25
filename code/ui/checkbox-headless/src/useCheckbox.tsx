'use client'

import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import type { GestureReponderEvent } from '@thestralui/web'
import { composeEventHandlers } from '@thestralui/helpers'
import { useLabelContext } from '@thestralui/label'
import React, { useMemo } from 'react'
import type { PressableProps, ViewProps } from '@thestralui/react-native-types'

import { BubbleInput } from './BubbleInput'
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
  const hasConsumerStoppedPropagationRef = React.useRef(false)
  // We set this to true by default so that events bubble to forms without JS (SSR)
  const isFormControl = isWeb ? (button ? Boolean(button.closest('form')) : true) : false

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
      if (isFormControl && 'isPropagationStopped' in event) {
        hasConsumerStoppedPropagationRef.current = event.isPropagationStopped()
        // if checkbox is in a form, stop propagation from the button so that we only propagate
        // one click event (from the input). We propagate changes from an input so that native
        // form validation works and form events reflect checkbox updates.
        if (!hasConsumerStoppedPropagationRef.current) event.stopPropagation()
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
        <BubbleInput
          isHidden
          control={button}
          bubbles={!hasConsumerStoppedPropagationRef.current}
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
