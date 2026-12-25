'use client'

import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import { registerFocusable } from '@thestralui/focusable'
import { composeEventHandlers } from '@thestralui/helpers'
import { useLabelContext } from '@thestralui/label'
import { useControllableState } from '@thestralui/use-controllable-state'
import type { ViewProps } from '@thestralui/web'
import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import type {
  GestureResponderEvent,
  PressableProps,
} from '@thestralui/react-native-types'
import { BubbleInput } from './BubbleInput'
import { getState } from './utils'

interface UseRadioGroupParams {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  name?: string
  native?: boolean
  accentColor?: string
  orientation: 'horizontal' | 'vertical'
  ref?: React.Ref<ReactElement>
}
export function useRadioGroup(params: UseRadioGroupParams) {
  const {
    value: valueProp,
    onValueChange,
    defaultValue,
    required,
    disabled,
    name,
    native,
    accentColor,
    orientation,
  } = params
  const [value, setValue] = useControllableState({
    notifyOnEdit: true,
    prop: valueProp,
    defaultProp: defaultValue!,
    onChange: onValueChange,
  })

  return {
    providerValue: {
      value,
      onChange: setValue,
      required,
      disabled,
      name,
      native,
      accentColor,
      orientation,
    },
    frameAttrs: {
      role: 'radiogroup' as any,
      'aria-orientation': orientation,
      ...(process.env.THESTRALUI_TARGET === 'web' &&
        required && { 'aria-required': true }),
      'data-disabled': disabled ? '' : undefined,
    },
    rovingFocusGroupAttrs: {
      orientation,
      loop: true,
    },
  }
}

interface UseRadioItemParams {
  radioGroupContext: React.Context<RadioGroupContextValue>
  value: string
  id?: string
  labelledBy?: string
  'aria-label'?: string
  disabled?: boolean
  ref?: any
  onPress?: ViewProps['onPress']
  onKeyDown?(event: RadioEvent<'onKeyDown'>): void
  onFocus?(event: RadioEvent<'onFocus'>): void
}

export type RadioGroupContextValue = {
  value?: string
  disabled?: boolean
  required?: boolean
  onChange?: (value: string) => void
  name?: string
  native?: boolean
  accentColor?: string
  orientation?: 'horizontal' | 'vertical'
}

const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

type RadioEvent<K extends 'onKeyDown' | 'onFocus'> =
  | Parameters<NonNullable<ViewProps[K]>>[0]
  | Parameters<NonNullable<PressableProps[K]>>[0]

export const useRadioGroupItem = (params: UseRadioItemParams) => {
  const {
    radioGroupContext,
    value,
    labelledBy: ariaLabelledby,
    disabled: itemDisabled,
    ref: refProp,
    id,
    onPress,
    onKeyDown,
    onFocus,
  } = params
  const {
    value: groupValue,
    disabled,
    required,
    onChange,
    name,
    native,
    accentColor,
    orientation,
  } = useContext(radioGroupContext)

  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const hasConsumerStoppedPropagationRef = useRef(false)
  const composedRefs = useComposedRefs<any>(refProp, setButton)
  const isArrowKeyPressedRef = useRef(false)

  const isFormControl = isWeb && (!button || !!button.closest('form'))

  const checked = groupValue === value
  const isDisabled = disabled || itemDisabled

  const labelId = useLabelContext(button)
  const caption = useNativeControlLabel(id)
  const labelProps = {
    'aria-label': params['aria-label'] ?? caption,
    'aria-labelledby': ariaLabelledby || labelId,
  }

  useEffect(() => {
    if (isWeb) {
      let clearArrow: ReturnType<typeof setTimeout> | undefined
      const trackArrow = (event: KeyboardEvent) => {
        if (!ARROW_KEYS.includes(event.key)) return
        clearTimeout(clearArrow)
        if (event.type === 'keydown') {
          isArrowKeyPressedRef.current = true
        } else {
          // Roving focus can move after the matching keyup.
          clearArrow = setTimeout(() => {
            isArrowKeyPressedRef.current = false
          })
        }
      }
      document.addEventListener('keydown', trackArrow)
      document.addEventListener('keyup', trackArrow)
      return () => {
        clearTimeout(clearArrow)
        document.removeEventListener('keydown', trackArrow)
        document.removeEventListener('keyup', trackArrow)
      }
    }
  }, [])

  useEffect(() => {
    if (process.env.THESTRALUI_TARGET !== 'native' || !id) return

    const control = {
      disabled: isDisabled,
      activate: () => {
        if (!checked) onChange?.(value)
      },
      focus: () => {},
    }
    return registerFocusable(id, control)
  }, [id, value, isDisabled, onChange, checked])

  const selectItem = () => {
    if (!checked) onChange?.(value)
  }

  return {
    providerValue: {
      checked,
      disabled: isDisabled,
    },
    checked,
    isFormControl,
    bubbleInput: (
      <BubbleInput
        isHidden={!native}
        bubbles={!hasConsumerStoppedPropagationRef.current}
        name={name}
        value={value}
        checked={checked}
        required={required}
        disabled={isDisabled}
        {...(isWeb &&
          native && {
            accentColor,
            id,
            onChange: selectItem,
            ...labelProps,
          })}
      />
    ),
    native,
    orientation,
    frameAttrs: {
      'data-state': getState(checked),
      'data-disabled': isDisabled ? '' : undefined,
      role: 'radio' as any,
      ...labelProps,
      'aria-checked': checked,
      'aria-required': required,
      disabled: isDisabled,
      ref: composedRefs,
      id,
      onPress: composeEventHandlers(onPress, (event: GestureResponderEvent) => {
        selectItem()

        if (isFormControl) {
          hasConsumerStoppedPropagationRef.current = event.isPropagationStopped()
          // if radio is in a form, stop propagation from the button so that we only propagate
          // one click event (from the input). We propagate changes from an input so that native
          // form validation works and form events reflect radio updates.
          if (!hasConsumerStoppedPropagationRef.current) event.stopPropagation()
        }
      }),

      ...(isWeb && {
        type: 'button',
        value,
        onKeyDown: composeEventHandlers(
          (event: RadioEvent<'onKeyDown'>) => {
            if ('key' in event) onKeyDown?.(event)
          },
          (event) => {
            // react-native-web and native expose the key on nativeEvent.
            const { key } = event.nativeEvent
            if (key === 'Enter' || key === ' ') selectItem()
          }
        ),
        onFocus: composeEventHandlers(
          (event: RadioEvent<'onFocus'>) => {
            if ('relatedTarget' in event) onFocus?.(event)
          },
          () => {
            /**
             * Our `RovingFocusGroup` will focus the radio when navigating with arrow keys
             * and we need to "check" it in that case. We click it to "check" it (instead
             * of updating `context.value`) so that the radio change event fires.
             */
            if (isArrowKeyPressedRef.current) {
              button?.click()
            }
          }
        ),
      }),
      ...(!isWeb && { onKeyDown, onFocus }),
    },
    rovingFocusGroupAttrs: {
      asChild: 'except-style' as const,
      tabIndex: isDisabled ? -1 : 0,
      active: checked,
    },
  }
}

export type RadioGroupItemContextValue = {
  checked: boolean
  disabled?: boolean
}

type UseRadioGroupItemIndicatorParams = {
  radioGroupItemContext: React.Context<RadioGroupItemContextValue>
  disabled?: boolean
}
export function useRadioGroupItemIndicator(params: UseRadioGroupItemIndicatorParams) {
  const { radioGroupItemContext, disabled, ...rest } = params
  const { checked, disabled: itemDisabled } = useContext(radioGroupItemContext)

  return {
    checked,
    'data-state': getState(checked),
    'data-disabled': disabled || itemDisabled ? '' : undefined,
    ...rest,
  }
}
