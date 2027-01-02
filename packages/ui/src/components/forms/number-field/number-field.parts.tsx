'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { subscribeInput } from '../../../runtime/ports/inputEvents'
import { applySelection } from '../../../runtime/ports/text-selection'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { nativeControlTarget } from '../../native-control-target'
import { fieldErrorText } from '../field/error-text'
import { FieldBoundary } from '../field/field-boundary'
import { useFieldState } from '../field/field-context'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.skin'
import { localeDigits } from '../input/locale-digits'
import { decimalModel, normalizeDecimal } from './decimal.model'
import type { NumberFieldProps, CurrencyFieldProps, Decimal } from './number-field.types'

type EditorProps = NumberFieldProps &
  Partial<Pick<CurrencyFieldProps, 'currency' | 'currencyDisplay'>>
type Draft = { text: string; owner: Decimal | null; locale?: string; invalid: boolean }

function canonical(value: Decimal | null | undefined) {
  return value == null ? value : (normalizeDecimal(value) ?? null)
}

function DecimalEditor(props: EditorProps) {
  const { min, max, fractionDigits, useGrouping, currencyDisplay, testID } = props
  const currency = props.currency?.toUpperCase()
  const locale = props.locale ?? pageLanguage?.()
  const direction = useDirection(props.direction)
  const system = useLook(props.native)
  const large = useAccessibleLayout()
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const digits = useMemo(() => localeDigits(locale), [locale])
  const model = useMemo(
    () =>
      decimalModel(
        { locale, min, max, fractionDigits, useGrouping, currency, currencyDisplay },
        digits
      ),
    [locale, min, max, fractionDigits, useGrouping, currency, currencyDisplay, digits]
  )
  const label =
    currency && !props.label.includes(currency)
      ? props.label + ' (' + currency + ')'
      : props.label
  const {
    value,
    setValue,
    controlRef,
    editorProps,
    disabled,
    readOnly,
    onFocus,
    onBlur,
  } = useValueField<Decimal | null>(
    {
      ...props,
      label,
      disabled: props.disabled || !model.valid,
      value: canonical(props.value),
      defaultValue: canonical(props.defaultValue),
    },
    null,
    { input: 'draft' }
  )
  const field = useFieldState()
  const errorId = useId()
  const [focused, setFocused] = useState(false)
  const [pressing, setPressing] = useState(false)
  // A web input blurs between pointer down and up. Keep the preview in place
  // until release so the next field or submit button stays under the pointer.
  const trackPress = isWeb && (focused || pressing)
  useIsomorphicLayoutEffect(() => {
    if (!trackPress) return
    return subscribeInput(
      () => setPressing(false),
      (type) => {
        if (type === 'mousedown' || type === 'touchstart') setPressing(true)
      }
    )
  }, [trackPress])
  const [draft, setDraft] = useState<Draft>()
  // An owner may reject a proposal without rendering. Never leave its draft
  // attached to a different value, or reinterpret valid digits in a new locale.
  const current =
    draft &&
    draft.owner === value &&
    (draft.invalid || ((focused || pressing) && draft.locale === locale))
      ? draft
      : undefined
  if (current !== draft) setDraft(undefined)
  const editing = (focused || pressing) && !disabled && !readOnly
  // Changing from grouped display to raw text moves a browser selection to
  // the end. Select the editable amount on entry so a replacement stays one edit.
  const selectedEditor = useRef<Parameters<typeof applySelection>[0]>(null)
  const selectOnEntry = useEvent(() => {
    if (isWeb && editing && !current) {
      applySelection(selectedEditor.current, 0, model.editable(value).length)
    }
  })
  useIsomorphicLayoutEffect(() => {
    if (editing) selectOnEntry()
  }, [editing, selectOnEntry])
  const raw = current?.text ?? model.editable(value)
  const parsed = model.parse(raw)
  const invalid = useLeafMessage('number.invalid', 'Enter a number')
  const range = useLeafMessage('number.range', 'Outside the allowed range')
  const precision = useLeafMessage(
    'number.precision',
    'Use at most {digits} decimal places',
    { digits: digits.format(model.fractionDigits) }
  )
  const sign = useLeafMessage('number.sign', 'Change sign')
  const messages = { invalid, incomplete: invalid, range, precision }
  const issue = parsed.error ? messages[parsed.error] : null
  const last = useRef<string | null>(null)
  const report = useEvent((next: string | null) => {
    if (last.current === next) return
    last.current = next
    props.onDraftErrorChange?.(next)
  })
  useIsomorphicLayoutEffect(() => {
    report(issue)
  }, [issue, report])
  function edit(text: string) {
    if (disabled || readOnly) return
    const next = model.parse(text)
    report(next.error ? messages[next.error] : null)
    setDraft({
      text,
      owner: next.error ? value : next.value,
      locale,
      invalid: !!next.error,
    })
    if (!next.error) setValue(next.value)
  }
  const showError =
    issue && !(editing && parsed.error === 'incomplete') && field.error !== issue
  const formatted = model.format(value)
  const description =
    [editorProps['aria-describedby'], showError && errorId].filter(Boolean).join(' ') ||
    undefined
  const hint =
    [editorProps.accessibilityHint, showError && issue].filter(Boolean).join('. ') ||
    undefined
  const preview = editing && !issue && value !== null && formatted !== raw
  const marker = editing && currency && (model.prefix || model.suffix)
  return (
    <FieldBoundary>
      <View style={props.style} direction={direction} gap={4} minWidth={0}>
        <View
          flexDirection={large ? 'column' : 'row'}
          alignItems={large ? 'stretch' : 'center'}
          direction="ltr"
          gap={8}
        >
          {marker && model.prefix && (
            <Text aria-hidden {...typography.text} color="color">
              {model.prefix}
            </Text>
          )}
          <Input
            {...editorProps}
            ref={controlRef}
            native={system}
            testID={testID}
            type="text"
            direction={
              props.prefix != null || props.suffix != null || props.action
                ? direction
                : 'ltr'
            }
            prefix={props.prefix}
            suffix={props.suffix}
            action={props.action}
            inputMode="decimal"
            autoCorrect={false}
            {...(!isWeb &&
              large && {
                multiline: true,
                scrollEnabled: false,
                submitBehavior: 'blurAndSubmit' as const,
              })}
            placeholder={props.placeholder}
            minWidth={0}
            flex={large ? undefined : 1}
            fontSize={typography.token.size}
            {...(system && {
              minHeight: Math.max(44, nativeControlTarget.minimum),
              paddingInline: large && !isWeb ? 8 : 12,
              backgroundColor: 'background',
              color: 'color',
              borderWidth: 1,
              borderRadius: isAndroid ? 4 : 8,
              borderColor: editing ? 'outline-color' : 'border-color',
            })}
            value={editing || (current && issue) ? raw : formatted}
            aria-invalid={editorProps['aria-invalid'] || !!showError}
            aria-describedby={description}
            accessibilityHint={isWeb ? undefined : hint}
            onChange={(event) => edit(event.target.value)}
            onFocus={(event) => {
              if (isWeb) selectedEditor.current = event.currentTarget
              setFocused(true)
              onFocus()
            }}
            onBlur={() => {
              setFocused(false)
              onBlur()
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || disabled || readOnly) return
              event.preventDefault()
              setDraft(undefined)
              report(null)
            }}
          />
          {marker && model.suffix && (
            <Text aria-hidden {...typography.text} color="color">
              {model.suffix}
            </Text>
          )}
          {!isWeb && model.allowNegative && !readOnly && (
            <Button
              testID={testID && testID + '-sign'}
              native={system}
              aria-label={sign}
              disabled={disabled}
              onPress={() => {
                controlRef.current?.focus()
                edit(model.toggleSign(raw))
              }}
            >
              ±
            </Button>
          )}
        </View>
        {preview && (
          <Text aria-hidden color="color-10" direction="ltr">
            {formatted}
          </Text>
        )}
        {showError && (
          <Text id={errorId} role="alert" {...fieldErrorText}>
            {issue}
          </Text>
        )}
      </View>
    </FieldBoundary>
  )
}

export function NumberField(props: NumberFieldProps) {
  return <DecimalEditor {...props} />
}

export function CurrencyField(props: CurrencyFieldProps) {
  return <DecimalEditor {...props} currency={props.currency ?? ''} />
}
