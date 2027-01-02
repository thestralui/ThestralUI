'use client'

import { useId, useRef, useState } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { containsTarget } from '../../../runtime/overlay/roving'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { PresentationButton } from '../../actions/button/presentation-button'
import { VisuallyHidden } from '../../typography/visually-hidden'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.skin'
import { InkSurface } from './ink-surface'
import {
  appendStroke,
  sameSignature,
  type Stroke,
  type Signature,
} from './signature-pad.model'
import type { SignaturePadProps } from './signature-pad.types'

const empty: readonly Stroke[] = []
type Method = Signature['kind']

export function SignaturePad(props: SignaturePadProps) {
  const { testID, label } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const action = useControlTypography(props.typographyRole ?? 'label')
  const buttonText = isWeb || !system ? action.text : undefined
  const [choice, choose] = useState<Method>(
    (props.value ?? props.defaultValue)?.kind ?? 'ink'
  )
  const [pending, confirm] = useState<{ signature: Signature; method: Method }>()
  const [failure, fail] = useState<'limit' | 'capture'>()
  const changeMethod = useRef<Method | undefined>(undefined)
  const field = useValueField<Signature | null, View>(props, null, {
    equals: sameSignature,
    onAccept(next) {
      fail(undefined)
      if (next === null && changeMethod.current) choose(changeMethod.current)
      changeMethod.current = undefined
      confirm(undefined)
    },
  })
  const { value, controlRef, disabled, readOnly, groupProps } = field
  const method = value?.kind ?? choice
  const strokes = value?.kind === 'ink' ? value.strokes : empty
  const height =
    props.height && props.height > 0 && Number.isFinite(props.height) ? props.height : 180
  const locked = disabled || readOnly
  const confirmation =
    pending && !locked && sameSignature(pending.signature, value)
      ? pending.method
      : undefined
  if (pending && !confirmation) confirm(undefined)
  const draw = useLeafMessage('signature.draw', 'Draw')
  const type = useLeafMessage('signature.type', 'Type instead')
  const name = useLeafMessage('signature.name', 'Type your name')
  const undo = useLeafMessage('signature.undo', 'Undo last stroke')
  const discard = useLeafMessage('signature.discard', 'Discard the current signature?')
  const clear = useLeafMessage('kit.clear', 'Clear')
  const cancel = useLeafMessage('kit.cancel', 'Cancel')
  const format = numberFormat({}, props.locale ?? (isWeb ? pageLanguage() : undefined))
  const count = useLeafMessage('signature.count', 'Strokes: {count}', {
    count: format.format(strokes.length),
  })
  const limit = useLeafMessage('signature.limit', 'Signature limit reached')
  const capture = useLeafMessage('signature.capture', 'Could not capture this stroke')
  const problem =
    failure === 'limit' ? limit : failure === 'capture' ? capture : undefined
  const status = useStatus(
    problem ?? (!isWeb && method === 'ink' && !readOnly ? count : '')
  )
  const prompt = useId()
  function error(reason: 'limit' | 'capture') {
    fail(reason)
    props.onError?.(reason)
  }
  function edit(next: Signature | null, after?: Method) {
    if (locked) return
    changeMethod.current = after
    if (!isWeb && method === 'ink') field.onFocus()
    field.setValue(next)
    if (!isWeb && method === 'ink') field.onBlur()
  }
  function select(next: Method) {
    if (locked || next === method) return
    if (value) confirm({ signature: value, method: next })
    else {
      fail(undefined)
      choose(next)
    }
  }
  function complete(stroke: Stroke) {
    const next = appendStroke(strokes, stroke)
    if (typeof next === 'string') error(next)
    else edit(next)
  }
  return (
    <FieldBoundary>
      <View
        {...groupProps}
        onFocus={field.onFocus}
        ref={readOnly ? controlRef : undefined}
        role="group"
        tabIndex={readOnly ? -1 : undefined}
        testID={testID}
        direction={direction}
        style={props.style}
        aria-disabled={disabled}
        width="100%"
        maxWidth={560}
        gap={10}
        opacity={disabled ? 0.55 : 1}
        onBlur={(event) => {
          if (!isWeb || !containsTarget(event.currentTarget, event.relatedTarget))
            field.onBlur()
        }}
      >
        {!field.inField && (
          <Text {...typography.text} color="color">
            {label}
          </Text>
        )}
        {!readOnly && (
          <View
            flexDirection="row"
            padding={4}
            gap={4}
            borderRadius={12}
            backgroundColor="background-press dark:color/10"
          >
            {(['ink', 'typed'] as const).map((kind) => (
              <PresentationButton
                key={kind}
                ref={kind === 'ink' ? controlRef : undefined}
                testID={testID && testID + (kind === 'ink' ? '-draw' : '-type')}
                aria-pressed={method === kind}
                flex={1}
                minWidth={0}
                padding={8}
                backgroundColor={
                  method === kind
                    ? 'background dark:color/20'
                    : 'transparent hover:background-hover press:background'
                }
                disabled={disabled}
                aria-disabled={disabled}
                onPress={() => select(kind)}
              >
                <Text
                  {...action.text}
                  color="color"
                  textAlign="center"
                  flexShrink={1}
                  overflowWrap="anywhere"
                >
                  {kind === 'ink' ? draw : type}
                </Text>
              </PresentationButton>
            ))}
          </View>
        )}
        {confirmation && !locked && value && (
          <View
            role="group"
            aria-labelledby={prompt}
            gap={8}
            padding={12}
            borderWidth={1}
            borderColor="border-color"
            borderRadius={10}
          >
            <Text id={prompt} {...typography.text} color="color">
              {discard}
            </Text>
            <View flexDirection="row" flexWrap="wrap" gap={8}>
              <Button
                native={system}
                type="button"
                textProps={buttonText}
                testID={testID && testID + '-cancel'}
                onPress={() => confirm(undefined)}
              >
                {cancel}
              </Button>
              <Button
                native={system}
                type="button"
                textProps={buttonText}
                testID={testID && testID + '-discard'}
                onPress={() => edit(null, confirmation)}
              >
                {clear}
              </Button>
            </View>
          </View>
        )}
        {method === 'ink' ? (
          <>
            <InkSurface
              system={system}
              testID={testID && testID + '-surface'}
              height={height}
              strokes={strokes}
              enabled={!locked && !confirmation}
              complete={complete}
              error={error}
            />
            <VisuallyHidden
              testID={testID && testID + '-count'}
              aria-live={isWeb && !readOnly ? 'polite' : undefined}
            >
              {count}
            </VisuallyHidden>
          </>
        ) : locked ? (
          <Text {...typography.text} color="color" overflowWrap="anywhere">
            {value?.kind === 'typed' ? value.name : ''}
          </Text>
        ) : (
          <Input
            testID={testID && testID + '-name'}
            native={system}
            aria-label={name}
            aria-required={props.required}
            aria-invalid={groupProps['aria-invalid']}
            aria-describedby={groupProps['aria-describedby']}
            placeholder={name}
            value={value?.kind === 'typed' ? value.name : ''}
            onFocus={field.onFocus}
            onBlur={field.onBlur}
            onChangeText={(text) =>
              edit(text.trim() ? { kind: 'typed', name: text } : null)
            }
          />
        )}
        {problem && (
          <Text {...typography.text} color="color">
            {problem}
          </Text>
        )}
        {!readOnly && (
          <View flexDirection="row" gap={8} flexWrap="wrap" justifyContent="flex-end">
            {method === 'ink' && (
              <Button
                native={system}
                type="button"
                variant="quiet"
                textProps={buttonText}
                testID={testID && testID + '-undo'}
                disabled={disabled || !strokes.length}
                onPress={() =>
                  edit(
                    strokes.length > 1
                      ? { kind: 'ink', strokes: strokes.slice(0, -1) }
                      : null
                  )
                }
              >
                {undo}
              </Button>
            )}
            <Button
              native={system}
              type="button"
              variant="quiet"
              textProps={buttonText}
              testID={testID && testID + '-clear'}
              disabled={disabled || !value}
              onPress={() => edit(null)}
            >
              {clear}
            </Button>
          </View>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
