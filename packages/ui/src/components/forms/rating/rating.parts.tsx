'use client'

import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ComponentType,
  type JSX,
} from 'react'
import { formatControlMessage } from '@thestralui/core/messages'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDragSession } from '../../../behaviors/gestures/drag-session'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isIos, isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { containsTarget } from '../../../runtime/overlay/roving'
import { useKeyboardTarget } from '../../../runtime/overlay/keyboard'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { ratingView } from '../../../runtime/ports/rating'
import { Path, Svg } from '../../../runtime/ports/vector'
import { html } from '../../../styling/html/html'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { SystemSymbol } from '../../media/icon/system-symbol'
import { nativeControlTarget } from '../../native-control-target'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { ratingKey, ratingScore } from './rating.model'
import type { RatingProps } from './rating.types'

const Radio = html.input as unknown as ComponentType<JSX.IntrinsicElements['input']>
const star = 'M12 2 15 8.3 22 9.3 17 14.2 18.2 21 12 17.8 5.8 21 7 14.2 2 9.3 9 8.3Z'
const half = 'M12 2V17.8L5.8 21 7 14.2 2 9.3 9 8.3Z'
let revision = 0

function Star({
  fill,
  apple,
  rtl,
  size,
}: {
  fill: number
  apple: boolean
  rtl: boolean
  size: number
}) {
  const theme = useTheme()
  const color = theme.color?.val
  if (apple)
    return (
      <SystemSymbol
        size={size}
        color={color}
        name={fill >= 1 ? 'star.fill' : fill > 0 ? 'star.leadinghalf.filled' : 'star'}
      />
    )
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={star}
        stroke={color}
        fill={fill >= 1 ? color : 'none'}
        strokeWidth={1.65}
        strokeLinejoin="round"
      />
      {fill === 0.5 && (
        <Path
          d={half}
          fill={color}
          transform={rtl ? 'translate(24 0) scale(-1 1)' : undefined}
        />
      )}
    </Svg>
  )
}

export function Rating(props: RatingProps) {
  const { testID, label, max = 5, step = 1, clearable = true } = props
  if (!Number.isInteger(max) || max < 1 || max > 10 || (step !== 1 && step !== 0.5))
    throw new RangeError('Rating requires 1 to 10 stars and a step of 1 or 0.5')
  const system = useLook(props.native)
  const material = isAndroid && system && !isWeb
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction)
  const rtl = direction === 'rtl'
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const field = useValueField<number | null, { focus(): void }>(props, null, {
    onAccept() {
      if (!material && !isWeb) performHaptic('selection')
    },
  })
  const { disabled, readOnly, setValue, onFocus, onBlur, controlRef } = field
  const {
    name: _name,
    required,
    disabled: _,
    readOnly: __,
    onFocus: _focus,
    onBlur: _blur,
    ...group
  } = field.editorProps
  const locked = disabled || readOnly
  const score = ratingScore(field.value, max, step)
  const [preview, setPreview] = useState<number>()
  const [focused, setFocused] = useState(false)
  const [target, setTarget] = useState<View | null>(null)
  const setHost = useCallback(
    (node: View | null) => {
      controlRef.current = node
      setTarget(node)
    },
    [controlRef]
  )
  const id = useId()
  const radios = useRef(new Map<number, ComponentRef<'input'>>())
  const minimum = nativeControlTarget.minimum || 44
  const [width, setWidth] = useState(max * minimum)
  const format = numberFormat({}, props.locale ?? (isWeb ? pageLanguage() : undefined))
  const pattern = useLeafMessage('rating.score', '{value} out of {max}')
  const empty = useLeafMessage('rating.empty', 'Unrated')
  const clear = useLeafMessage('rating.clear', 'Clear rating')
  const less = useLeafMessage('stepper.decrease', '{label} −', { label })
  const more = useLeafMessage('stepper.increase', '{label} +', { label })
  function describe(n: number) {
    return formatControlMessage(pattern, {
      value: format.format(n),
      max: format.format(max),
    })
  }
  const text = score == null ? empty : describe(score)
  const token = useMemo(
    () => ++revision,
    [score, max, step, locked, label, direction, testID]
  )
  const at = (x: number) =>
    ratingScore(
      Math.ceil(((rtl ? width - x : x) * max) / width / step) * step,
      max,
      step
    )!
  function edit(next: number | null) {
    if (locked || (next === null && !clearable) || next === score) return
    if (!isWeb) onFocus()
    setValue(next)
    if (!isWeb) onBlur()
  }
  function key(key: string, from = score ?? 0) {
    const next = ratingKey(key, from, max, step, rtl)
    if (next === undefined || locked) return false
    radios.current.get(next)?.focus()
    edit(next)
    return true
  }
  useKeyboardTarget(
    !isWeb && !material && !locked ? target : null,
    'horizontal',
    false,
    (event) => key(event.key)
  )
  const drag = useDragSession({
    axis: 'x',
    owner: token,
    disabled: locked || material,
    onMove: ({ x }) => setPreview(at(x)),
    onEnd: ({ x }) => {
      setPreview(undefined)
      edit(at(x))
      radios.current.get(at(x))?.focus()
    },
    onTap: ({ x }) => {
      if (!isWeb) edit(at(x))
    },
    onCancel: () => setPreview(undefined),
  })
  const Host = material ? ratingView() : undefined
  const active = score ?? step
  const controls = !readOnly && (width * step) / max < minimum
  const size = Math.max(1, Math.min(system ? 32 : 30, width / max - 4))
  return (
    <FieldBoundary>
      <View
        direction={direction}
        style={props.style}
        gap={4}
        alignItems="flex-start"
        opacity={disabled ? 0.55 : 1}
        {...(isWeb && {
          onFocus,
          onBlur: (event) => {
            if (!containsTarget(event.currentTarget, event.relatedTarget)) onBlur()
          },
        })}
      >
        {!field.inField && (
          <Text {...typography.text} color="color">
            {label}
          </Text>
        )}
        {material
          ? Host && (
              <View
                ref={controlRef as React.RefObject<View | null>}
                maxWidth="100%"
                tabIndex={-1}
              >
                <Host
                  testID={testID}
                  style={{ height: 48, width: max * 48, maxWidth: '100%' }}
                  configuration={{
                    revision: token,
                    label,
                    text,
                    max,
                    step,
                    score: score ?? 0,
                    readOnly,
                    enabled: !disabled,
                    direction,
                    scheme: scheme ?? undefined,
                  }}
                  onRatingChange={({ nativeEvent }) => {
                    if (nativeEvent.revision === token)
                      edit(
                        nativeEvent.score === 0
                          ? null
                          : ratingScore(nativeEvent.score, max, step)
                      )
                  }}
                />
              </View>
            )
          : drag.wrap(
              <View
                {...group}
                {...drag.handlers}
                testID={testID}
                ref={isWeb && !readOnly ? undefined : setHost}
                onLayout={({ nativeEvent }) => {
                  if (nativeEvent.layout.width) setWidth(nativeEvent.layout.width)
                }}
                role={isWeb ? (readOnly ? 'img' : 'radiogroup') : undefined}
                aria-label={readOnly ? label + ', ' + text : label}
                aria-required={required}
                aria-disabled={disabled}
                tabIndex={readOnly ? -1 : undefined}
                {...(!isWeb && {
                  accessible: true,
                  accessibilityRole: readOnly
                    ? ('text' as const)
                    : ('adjustable' as const),
                  accessibilityValue: { text, min: 0, max, now: score ?? 0 },
                  accessibilityActions: locked
                    ? []
                    : [{ name: 'increment' }, { name: 'decrement' }],
                  onAccessibilityAction: ({ nativeEvent }) =>
                    key(nativeEvent.actionName === 'increment' ? 'ArrowUp' : 'ArrowDown'),
                })}
                flexDirection="row"
                alignItems="center"
                width={max * minimum}
                maxWidth="100%"
                height={minimum}
                position="relative"
                borderRadius={8}
                backgroundColor={focused ? 'color/5' : 'transparent'}
                {...(focused && {
                  outlineColor: 'outline-color',
                  outlineWidth: 2,
                  outlineStyle: 'solid' as const,
                })}
              >
                {Array.from({ length: max }, (_, index) => (
                  <View
                    key={index}
                    flex={1}
                    pointerEvents="none"
                    aria-hidden
                    alignItems="center"
                  >
                    <Star
                      size={size}
                      apple={system && isIos && !isWeb}
                      rtl={rtl}
                      fill={(preview ?? score ?? 0) - index}
                    />
                  </View>
                ))}
                {isWeb &&
                  !readOnly &&
                  Array.from({ length: max / step }, (_, i) => {
                    const n = (i + 1) * step
                    return (
                      <Radio
                        key={n}
                        ref={(node) => {
                          if (node) radios.current.set(n, node)
                          else radios.current.delete(n)
                          if (active === n) controlRef.current = node
                        }}
                        type="radio"
                        name={id}
                        aria-label={describe(n)}
                        disabled={disabled}
                        checked={score === n}
                        tabIndex={active === n ? 0 : -1}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onChange={() => edit(n)}
                        onKeyDown={(event) => {
                          if (key(event.key, n)) event.preventDefault()
                        }}
                        style={{
                          position: 'absolute',
                          top: 0,
                          insetInlineStart: ((n - step) / max) * 100 + '%',
                          margin: 0,
                          width: (step / max) * 100 + '%',
                          height: '100%',
                          opacity: 0,
                          cursor: disabled ? 'default' : 'pointer',
                        }}
                      />
                    )
                  })}
              </View>
            )}
        <View
          flexDirection="row"
          alignItems="center"
          flexWrap="wrap"
          gap={8}
          maxWidth="100%"
        >
          <Text
            {...typography.text}
            testID={testID && testID + '-score'}
            color="color"
            flexShrink={1}
          >
            {preview ? describe(preview) : text}
          </Text>
          {controls &&
            ([-1, 1] as const).map((delta) => (
              <Button
                key={delta}
                type="button"
                native={system}
                minWidth={minimum}
                minHeight={minimum}
                testID={testID && testID + (delta === 1 ? '-more' : '-less')}
                aria-label={delta === 1 ? more : less}
                disabled={locked || (delta === 1 ? score === max : (score ?? 0) <= step)}
                onPress={() => key(delta === 1 ? 'ArrowUp' : 'ArrowDown')}
              >
                {delta === 1 ? '+' : '−'}
              </Button>
            ))}
          {clearable && !readOnly && (
            <Button
              native={system}
              type="button"
              minHeight={minimum}
              testID={testID && testID + '-clear'}
              disabled={locked || score == null}
              onPress={() => edit(null)}
            >
              {clear}
            </Button>
          )}
        </View>
      </View>
    </FieldBoundary>
  )
}
