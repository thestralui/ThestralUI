'use client'

import { ChoiceInput, useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb as runtimeIsWeb } from '@thestralui/constants'
import { registerFocusable } from '@thestralui/focusable'
import { composeEventHandlers } from '@thestralui/helpers'
import { useLabelContext } from '@thestralui/label'
import { useControllableState } from '@thestralui/use-controllable-state'
import type { ViewProps } from '@thestralui/web'
import type { ReactElement } from 'react'
import { useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import type {
  GestureResponderEvent,
  PressableProps,
} from '@thestralui/react-native-types'
import { BubbleInput } from './BubbleInput'
import { getState } from './utils'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb
const resetRadioGroup = Symbol('resetRadioGroup')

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
  const fallbackName = useId()
  const [value, setValue] = useControllableState({
    notifyOnEdit: true,
    prop: valueProp,
    defaultProp: defaultValue!,
    onChange: onValueChange,
  })

  const providerValue = {
    value,
    onChange: setValue,
    required,
    disabled,
    name: isWeb ? name || fallbackName : name,
    native,
    accentColor,
    orientation,
  }
  // Reset is private coordination between this hook and its item hook.
  if (isWeb && valueProp === undefined) {
    Object.assign(providerValue, { [resetRadioGroup]: () => setValue(defaultValue!) })
  }
  return {
    providerValue,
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

// The browser already associates the label and focuses the radio button.
// Only native hosts subscribe to captions and register focus callbacks.
const useRadioBinding =
  process.env.THESTRALUI_TARGET === 'web' ? () => undefined : useNativeRadioBinding

function useNativeRadioBinding(
  id: string | undefined,
  value: string,
  isDisabled: boolean | undefined,
  onChange: RadioGroupContextValue['onChange'],
  checked: boolean
) {
  const caption = useNativeControlLabel(id)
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
  return caption
}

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
    [resetRadioGroup]: reset,
    name,
    native,
    accentColor,
    orientation,
  }: RadioGroupContextValue & { [resetRadioGroup]?: () => void } = useContext(
    radioGroupContext
  )

  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const activation = useRef(false)
  const composedRefs = useComposedRefs<any>(refProp, setButton)
  const isArrowKeyPressedRef = useRef(false)

  const isFormControl = isWeb && (!button || !!button.closest?.('form'))

  const handleKeyDown: import('@thestralui/helpers').EventHandler<
    RadioEvent<'onKeyDown'>
  > = (event) => {
    if ('key' in event) onKeyDown?.(event)
  }
  const checked = groupValue === value
  const isDisabled = disabled || itemDisabled

  const labelId = useLabelContext(button)
  const caption = useRadioBinding(id, value, isDisabled, onChange, checked)
  const labelProps = {
    'aria-label': params['aria-label'] ?? caption,
    'aria-labelledby': ariaLabelledby || labelId,
  }

  useEffect(() => {
    if (isWeb && button) {
      const group = button.closest?.('[role="radiogroup"]')
      if (!group) return
      let clearArrow: ReturnType<typeof setTimeout> | undefined
      const trackArrow = (event: Event) => {
        const origin = event.target as HTMLElement
        if (
          !ARROW_KEYS.includes((event as KeyboardEvent).key) ||
          origin.closest('[role="radiogroup"]') !== group ||
          origin.getAttribute('role') !== 'radio'
        )
          return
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
      group.addEventListener('keydown', trackArrow)
      group.addEventListener('keyup', trackArrow)
      return () => {
        clearTimeout(clearArrow)
        group.removeEventListener('keydown', trackArrow)
        group.removeEventListener('keyup', trackArrow)
      }
    }
  }, [button])

  const handleFocus = useCallback<
    import('@thestralui/helpers').EventHandler<RadioEvent<'onFocus'>>
  >(
    (event: RadioEvent<'onFocus'>) => {
      if ('relatedTarget' in event) onFocus?.(event)
      if (event.defaultPrevented || ('isCanceled' in event && event.isCanceled)) return
      // Roving focus moves on arrows. Click to fire the usual radio change event.
      if (isArrowKeyPressedRef.current) {
        isArrowKeyPressedRef.current = false
        button?.click()
      }
    },
    [button, onFocus]
  )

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
    bubbleInput: native ? (
      <BubbleInput
        name={name}
        value={value}
        checked={checked}
        required={required}
        disabled={isDisabled}
        accentColor={accentColor}
        id={id}
        onChange={selectItem}
        reset={reset}
        {...labelProps}
      />
    ) : (
      <ChoiceInput
        type="radio"
        control={button}
        name={name}
        activation={activation}
        value={value}
        checked={checked}
        required={required}
        disabled={isDisabled}
        reset={reset}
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
          activation.current =
            process.env.THESTRALUI_TARGET !== 'web' ||
            !('isPropagationStopped' in event && event.isPropagationStopped())
          event.stopPropagation?.()
          queueMicrotask(() => {
            activation.current = false
          })
        }
      }),

      ...(isWeb && {
        type: 'button',
        value,
        // HTML buttons already activate on Enter and Space. The press path
        // owns selection so an inner editor or a canceled press cannot edit.
        onKeyDown: handleKeyDown,
        onFocus: handleFocus,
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
