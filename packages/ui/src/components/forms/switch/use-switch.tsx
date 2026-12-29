import { hasForm } from '../../../runtime/ports/choice-owner'
import { useComposedRefs } from '../../../runtime/refs'
import { isWeb } from '../../../runtime/environment'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { useLabelContext } from '../../typography/label'
import { ChoiceInput } from '../../../runtime/ports/choice'
import { useNativeControlLabel } from '../../../behaviors/accessibility/nativeControlLabels'
import * as React from 'react'
import type {
  GestureResponderEvent,
  PressableProps,
  ViewInstance,
  ViewProps,
} from '../../../styling/types/native'

type SwitchBaseProps = ViewProps & Pick<PressableProps, 'onPress'>

export type SwitchExtraProps = {
  labeledBy?: string
  disabled?: boolean
  form?: string
  name?: string
  value?: string
  checked?: boolean
  defaultChecked?: boolean
  required?: boolean
  onCheckedChange?(checked: boolean): void
}

export type SwitchProps = SwitchBaseProps & SwitchExtraProps
export type SwitchState = boolean

function getState(checked: SwitchState) {
  return checked ? 'checked' : 'unchecked'
}

export function useSwitch<
  View extends ViewInstance | HTMLButtonElement,
  P extends SwitchProps,
>(
  props: P,
  [checked, setChecked]: [SwitchState, React.Dispatch<React.SetStateAction<SwitchState>>],
  ref: React.Ref<View>
) {
  const activation = React.useRef(false)
  const initial = React.useRef(props.defaultChecked ?? checked)
  const [button, setButton] = React.useState<HTMLButtonElement | null>(null)
  const composedRefs = useComposedRefs<View>(ref, setButton as any)
  const labelId = useLabelContext(button)
  const caption = useNativeControlLabel(props.id)
  const disabled =
    props.disabled ||
    props.accessibilityState?.disabled ||
    props['aria-disabled'] === true
  if (process.env.THESTRALUI_TARGET === 'native') {
    return {
      switchProps: {
        role: props.role ?? 'switch',
        accessibilityState: { ...props.accessibilityState, checked, disabled },
        accessibilityHint: props.accessibilityHint,
        accessibilityActions: props.accessibilityActions,
        onAccessibilityAction: props.onAccessibilityAction,
        accessibilityValue: props.accessibilityValue,
        accessibilityLabelledBy:
          props['aria-labelledby'] ?? props.accessibilityLabelledBy,
        accessibilityLabel: props['aria-label'] ?? props.accessibilityLabel ?? caption,
        'aria-checked': checked,
        'aria-disabled': disabled,
        onPress(event?: GestureResponderEvent) {
          if (disabled) return
          if (event) props.onPress?.(event)
          if (!event?.defaultPrevented) setChecked((prevChecked) => !prevChecked)
        },
      } satisfies SwitchBaseProps,
      switchRef: ref,
      bubbleInput: null,
    }
  } else {
    const { name, value, required } = props
    // We set this to true by default so that events bubble to forms without JS (SSR)
    const isFormControl = isWeb && (!button || props.form != null || hasForm(button))

    const labelled =
      props['aria-labelledby'] ??
      props.accessibilityLabelledBy ??
      props.labeledBy ??
      labelId
    const ariaLabelledBy = Array.isArray(labelled) ? labelled.join(' ') : labelled
    const toggle = (event: GestureResponderEvent) => {
      setChecked((prevChecked) => !prevChecked)
      if (isFormControl) {
        activation.current =
          process.env.THESTRALUI_TARGET !== 'web' ||
          !('isPropagationStopped' in event && event.isPropagationStopped())
        event.stopPropagation?.()
        queueMicrotask(() => {
          activation.current = false
        })
      }
    }
    const handlePress: import('../../../styling/composeEventHandlers').EventHandler<
      GestureResponderEvent
    > = (event) => {
      composeEventHandlers(props.onPress, toggle)?.(event)
    }
    return {
      switchProps: {
        role: props.role ?? 'switch',
        'aria-checked': checked,
        ...(isWeb
          ? {
              ...(required && { 'aria-required': true }),
              tabIndex: disabled ? undefined : (props.tabIndex ?? 0),
              'data-state': getState(checked),
              'data-disabled': disabled ? '' : undefined,
              disabled: disabled,
            }
          : {}),
        'aria-labelledby': ariaLabelledBy,
        onPress: disabled ? undefined : handlePress,
      } satisfies SwitchBaseProps,
      switchRef: composedRefs,
      /**
       * insert as a sibling of your switch (should not be inside the switch)
       */
      bubbleInput:
        isWeb && isFormControl ? (
          <ChoiceInput
            type="checkbox"
            control={button}
            form={props.form}
            activation={activation}
            reset={
              props.checked === undefined ? () => setChecked(initial.current) : undefined
            }
            name={name}
            value={value}
            checked={checked}
            required={required}
            disabled={disabled}
          />
        ) : null,
    }
  }
}
