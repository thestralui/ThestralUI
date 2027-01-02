'use client'
import { inputRange } from '@thestralui/core/controls/range'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useKeyboardTarget } from '../../../runtime/overlay/keyboard'
import { containsTarget } from '../../../runtime/overlay/roving'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useComposedRefs } from '../../../runtime/refs'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { DrawnControlSymbol } from '../../media/icon/drawn-control-symbol'
import { XStack } from '../../layout/stack'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import type { StepperProps } from './stepper.types'
import type { SystemStepperProps } from './system-stepper.types'

export function SameStyleStepper(props: Omit<StepperProps, 'native'>) {
  return <StepperBody {...props} />
}

function Actions({
  value,
  step,
  min,
  max,
  disabled,
  label,
  testID,
  change,
  children,
}: SystemStepperProps & {
  change: (number: number) => void
  children: React.ReactNode
}) {
  const increase = useLeafMessage(
    isWeb ? 'stepper.increase' : 'stepper.increaseNative',
    '{label} +',
    { label }
  )
  const decrease = useLeafMessage(
    isWeb ? 'stepper.decrease' : 'stepper.decreaseNative',
    '{label} −',
    { label }
  )
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const repeated = useRef(false)
  const stop = useEvent(() => {
    clearTimeout(timer.current)
    timer.current = undefined
  })
  useEffect(() => {
    if (disabled) stop()
    return stop
  }, [disabled, stop])
  const next = (sign: number) =>
    inputRange(value + sign * (step ?? 1), min, max, step).value
  const tick = useEvent((sign: number, expected: number) => {
    const proposal = next(sign)
    if (disabled || value !== expected || value === proposal) return
    repeated.current = true
    change(proposal)
    return proposal
  })
  function button(sign: number) {
    const locked = disabled || next(sign) === value
    const title = sign > 0 ? increase : decrease
    function start() {
      stop()
      repeated.current = false
      if (locked) return
      function repeat(expected: number) {
        const proposal = tick(sign, expected)
        if (proposal === undefined) return stop()
        timer.current = setTimeout(() => repeat(proposal), 100)
      }
      timer.current = setTimeout(() => repeat(value), 450)
    }
    return (
      <PresentationButton
        testID={testID && testID + (sign > 0 ? '-increase' : '-decrease')}
        disabled={locked}
        opacity={locked ? 0.45 : 1}
        minWidth={48}
        minHeight={48}
        backgroundColor="background-hover"
        aria-label={title}
        accessibilityLabel={title}
        {...(isWeb
          ? {
              onPointerDown: start,
              onPointerUp: stop,
              onPointerCancel: stop,
              onPointerLeave: stop,
              onBlur: stop,
            }
          : { onPressIn: start, onPressOut: stop })}
        onPress={() => {
          stop()
          if (!locked && !repeated.current) change(next(sign))
          repeated.current = false
        }}
      >
        <DrawnControlSymbol name={sign > 0 ? 'plus' : 'minus'} baseSize={20} />
      </PresentationButton>
    )
  }
  if (!useDrawnControl('SystemStepper', 'Stepper')) return null
  return (
    <XStack alignItems="center" gap={8}>
      {button(-1)}
      {children}
      {button(1)}
    </XStack>
  )
}

export function StepperBody({
  Host,
  ...props
}: StepperProps & { Host?: ComponentType<SystemStepperProps> }) {
  const { label, min, max, testID, showValue = true } = props
  const direction = useDirection(props.direction)
  const largeText = useAccessibleLayout()
  const type = useControlTypography(props.typographyRole ?? 'body')
  const step =
    props.step && props.step > 0 && Number.isFinite(props.step) ? props.step : 1
  const snap = (n: number) => inputRange(n, min, max, step).value
  const first = snap(NaN)
  const last = snap(inputRange(first, min, max, step).max)
  const {
    value,
    setValue,
    disabled: fieldDisabled,
    readOnly,
    groupProps,
    controlRef,
    onFocus,
    onBlur,
  } = useValueField<number, ThestralUIElement>(props, first, {
    resolve: snap,
    onAccept: () => {
      if (!Host && !isWeb) performHaptic('selection')
    },
  })
  const disabled = fieldDisabled || readOnly || first === last
  const formatted = numberFormat(
    { maximumFractionDigits: 20 },
    props.locale ?? (isWeb ? pageLanguage() : undefined)
  ).format(value)
  const beside = !!Host && !largeText
  const outside = !!Host || formatted.length > 8
  const display = showValue && (
    <Text
      {...type.text}
      color="color"
      minWidth={32}
      flexShrink={beside ? 1 : 0}
      textAlign="center"
      direction="ltr"
      testID={testID && testID + '-value'}
    >
      {formatted}
    </Text>
  )
  function change(n: number) {
    if (disabled) return
    if (!isWeb) onFocus()
    setValue(snap(n))
    if (!isWeb) onBlur()
  }
  function keyDown(key: string) {
    const next = {
      ArrowUp: value + step,
      ArrowDown: value - step,
      Home: first,
      End: last,
      ArrowRight: value + (direction === 'rtl' ? -step : step),
      ArrowLeft: value + (direction === 'rtl' ? step : -step),
    }[key]
    if (next == null || disabled) return false
    change(next)
    return true
  }
  const [target, setTarget] = useState<ThestralUIElement | null>(null)
  const ref = useComposedRefs(controlRef, !isWeb && !Host ? setTarget : undefined)
  // Observe Home and End as well as the arrows on both axes.
  useKeyboardTarget(!disabled && !Host ? target : null, 'both', true, (event) => {
    if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey)
      keyDown(event.key)
  })
  const common = {
    label,
    min: first,
    max: last,
    step,
    value,
    direction,
    disabled,
    onValueChange: change,
    typographyRole: props.typographyRole,
  }
  return (
    <FieldBoundary>
      <View
        {...groupProps}
        aria-disabled={disabled || undefined}
        onFocus={onFocus}
        onBlur={onBlur}
        testID={testID}
        ref={ref}
        style={props.style}
        direction={direction}
        flexDirection={beside ? 'row' : 'column'}
        alignItems="center"
        alignSelf="flex-start"
        maxWidth="100%"
        gap={beside ? 8 : 4}
        {...(isWeb
          ? {
              role: 'group' as const,
              tabIndex: -1,
              'aria-label': label + ', ' + formatted,
              onBlur: (e: React.FocusEvent<React.ComponentRef<'span'>>) => {
                if (!containsTarget(e.currentTarget, e.relatedTarget)) onBlur()
              },
              onKeyDown: (e: React.KeyboardEvent) => {
                if (keyDown(e.key)) e.preventDefault()
              },
            }
          : !Host
            ? {
                accessible: true,
                accessibilityRole: 'adjustable' as const,
                outlineWidth: 'focus:2px' as const,
                outlineStyle: 'focus:solid' as const,
                outlineColor: 'focus:outline-color' as const,
                accessibilityValue: {
                  min: first,
                  max: last,
                  now: value,
                  text: formatted,
                },
                accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
                onAccessibilityAction: ({
                  nativeEvent,
                }: {
                  nativeEvent: { actionName: string }
                }) =>
                  change(value + (nativeEvent.actionName === 'increment' ? step : -step)),
              }
            : {})}
      >
        {outside && display}
        {Host ? (
          <Host {...common} testID={testID && testID + '-host'} showValue={false} />
        ) : (
          <SameStyle>
            <Actions {...common} testID={testID} change={change}>
              {!outside && display}
            </Actions>
          </SameStyle>
        )}
      </View>
    </FieldBoundary>
  )
}
