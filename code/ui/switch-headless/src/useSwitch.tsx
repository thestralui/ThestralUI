import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import { composeEventHandlers } from '@thestralui/helpers'
import { useLabelContext } from '@thestralui/label'
import { usePrevious } from '@thestralui/use-previous'
import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import * as React from 'react'
import type {
  GestureResponderEvent,
  PressableProps,
  ViewInstance,
  ViewProps,
} from '@thestralui/react-native-types'

type SwitchBaseProps = ViewProps & Pick<PressableProps, 'onPress'>

export type SwitchExtraProps = {
  labeledBy?: string
  disabled?: boolean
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

type InputProps = React.HTMLProps<'input'>

interface BubbleInputProps extends Omit<InputProps, 'checked'> {
  checked: boolean
  control: HTMLElement | null
  bubbles: boolean
}

// TODO make this native friendly
const BubbleInput = (props: BubbleInputProps) => {
  const { control, checked, bubbles = true, ...inputProps } = props
  const ref = React.useRef<HTMLInputElement>(null)
  const prevChecked = usePrevious(checked)

  // Bubble checked change to parents (e.g form change event)
  React.useEffect(() => {
    const input = ref.current!
    const inputProto = window.HTMLInputElement.prototype
    const descriptor = Object.getOwnPropertyDescriptor(
      inputProto,
      'checked'
    ) as PropertyDescriptor
    const setChecked = descriptor.set
    if (prevChecked !== checked && setChecked) {
      const event = new Event('click', { bubbles })
      setChecked.call(input, checked)
      input.dispatchEvent(event)
    }
  }, [prevChecked, checked, bubbles])

  return (
    // @ts-ignore
    <input
      type="checkbox"
      aria-hidden
      defaultChecked={checked}
      {...inputProps}
      tabIndex={-1}
      ref={ref}
      style={{
        ...props.style,
        position: 'absolute',
        pointerEvents: 'none',
        opacity: 0,
        margin: 0,
      }}
    />
  )
}

export function useSwitch<
  View extends ViewInstance | HTMLButtonElement,
  P extends SwitchProps,
>(
  props: P,
  [checked, setChecked]: [SwitchState, React.Dispatch<React.SetStateAction<SwitchState>>],
  ref: React.Ref<View>
) {
  const [bubbles, setBubbles] = React.useState(true)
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
    const [button, setButton] = React.useState<HTMLButtonElement | null>(null)
    const composedRefs = useComposedRefs<View>(ref, setButton as any)
    // We set this to true by default so that events bubble to forms without JS (SSR)
    const isFormControl = isWeb
      ? button
        ? Boolean(button.closest('form'))
        : true
      : false

    const labelId = useLabelContext(button)
    const ariaLabelledBy = props['aria-labelledby'] || props.labeledBy || labelId
    return {
      switchProps: {
        role: 'switch',
        'aria-checked': checked,
        ...(isWeb
          ? {
              ...(required && { 'aria-required': true }),
              tabIndex: disabled ? undefined : 0,
              'data-state': getState(checked),
              'data-disabled': disabled ? '' : undefined,
              disabled: disabled,
            }
          : {}),
        'aria-labelledby': ariaLabelledBy,
        onPress: disabled
          ? undefined
          : composeEventHandlers(props.onPress, (event: GestureResponderEvent) => {
              setChecked((prevChecked) => !prevChecked)
              if (isWeb && isFormControl) {
                const stopped = event.isPropagationStopped()
                setBubbles(!stopped)
                // if switch is in a form, stop propagation from the button so that we only propagate
                // one click event (from the input). We propagate changes from an input so that native
                // form validation works and form events reflect switch updates.
                if (!stopped) event.stopPropagation()
              }
            }),
      } satisfies SwitchBaseProps,
      switchRef: composedRefs,
      /**
       * insert as a sibling of your switch (should not be inside the switch)
       */
      bubbleInput:
        isWeb && isFormControl ? (
          <BubbleInput
            control={button}
            bubbles={bubbles}
            name={name}
            value={value}
            checked={checked}
            required={required}
            disabled={disabled}
            // We transform because the input is absolutely positioned but we have
            // rendered it **after** the button. This pulls it back to sit on top
            // of the button.
            style={{ transform: 'translateX(-100%)' }}
          />
        ) : null,
    }
  }
}
