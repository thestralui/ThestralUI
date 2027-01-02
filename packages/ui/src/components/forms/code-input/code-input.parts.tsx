'use client'

import { useId, useMemo, useState } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { nativeControlTarget } from '../../native-control-target'
import { fieldErrorText } from '../field/error-text'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.parts'
import { localeDigits } from '../input/locale-digits'
import { decodeCode } from './code-input.model'
import type { CodeInputProps } from './code-input.types'

const contrast = `
@media (forced-colors: active) {
  [data-code-editor] { color:CanvasText !important; caret-color:auto !important; border:1px solid CanvasText !important; }
  [data-code-editor]:focus { outline:2px solid Highlight !important; }
  [data-code-cells] { display:none !important; }
}
`

export function CodeInput(props: CodeInputProps) {
  const { length = 6, masked, alphabet = 'digits', testID } = props
  if (!Number.isInteger(length) || length < 1 || length > 12) {
    throw new RangeError('CodeInput length must be an integer from 1 to 12')
  }

  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const large = useAccessibleLayout()
  const digits = useMemo(() => localeDigits(props.locale), [props.locale])
  const letters = alphabet === 'alphanumeric'
  const decode = (text: string, offset?: number) =>
    decodeCode(text, length, letters, digits.decode, offset)
  const field = useValueField<string>(
    {
      ...props,
      value: props.value === undefined ? undefined : (decode(props.value)?.value ?? ''),
      defaultValue: decode(props.defaultValue ?? '')?.value ?? '',
    },
    '',
    {
      input: 'draft',
      onAccept(next) {
        if (next.length === length) props.onComplete?.(next)
      },
    }
  )
  const { value, disabled, readOnly, editorProps, controlRef } = field
  const [focused, setFocused] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [composition, setComposition] = useState<string>()
  const [selection, setSelection] = useState({ start: 0, end: 0 })
  const [placement, setPlacement] = useState<{ start: number; end: number }>()
  const [width, setWidth] = useState<number>()
  const size = typography.token.size
  const gap = system ? 8 : 4
  const ideal = Math.max(44, size + 20) * length + gap * (length - 1)
  const cells =
    !large &&
    composition == null &&
    (width == null || width >= (size + 10) * length + gap * (length - 1))
  const description = useId()
  const progress = useLeafMessage('code.progress', '{count} of {total} characters', {
    count: digits.format(value.length),
    total: digits.format(length),
  })
  const error = useLeafMessage('code.invalid', 'Check the code and try again')
  const hint = invalid ? error : progress
  const status = useStatus(focused && !disabled ? hint : undefined)

  function place(offset: number) {
    const range = { start: offset, end: offset }
    setSelection(range)
    setPlacement(range)
  }

  function edit(raw: string, caret?: number | null) {
    if (readOnly || disabled) return
    const next = decode(raw, caret ?? raw.length - (value.length - selection.end))
    setInvalid(!next)
    if (!next) {
      setPlacement(selection)
      return
    }
    if (raw !== next.value) place(next.caret)
    else setPlacement(undefined)
    field.setValue(next.value)
  }

  function tap(x: number) {
    if (!cells || !width || disabled) return
    const index = Math.floor(((x + gap / 2) * length) / (width + gap))
    place(Math.max(0, Math.min(index, value.length)))
  }

  const active = focused && !disabled
  const cursor = Math.min(selection.start, value.length)
  const collapsed = selection.start === selection.end
  return (
    <FieldBoundary>
      <View style={props.style} direction={direction} gap={4}>
        {isWeb && getStyleTags([['', '', 'code-input', undefined, [contrast]]])}
        <View
          position="relative"
          direction="ltr"
          maxWidth="100%"
          width={ideal}
          minHeight={Math.max(
            nativeControlTarget.minimum,
            48,
            typography.token.lineHeight + 18
          )}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          // Fade the cells and the underlying editor as a single image.
          {...(isAndroid &&
            disabled &&
            cells && { needsOffscreenAlphaCompositing: true })}
          opacity={disabled ? 0.55 : 1}
        >
          <Input
            {...editorProps}
            ref={controlRef}
            testID={testID}
            native={system}
            autoFocus={props.autoFocus}
            autoComplete={isAndroid ? 'sms-otp' : 'one-time-code'}
            textContentType="oneTimeCode"
            type={masked ? 'password' : 'text'}
            inputMode={letters ? 'text' : 'numeric'}
            autoCapitalize={letters ? 'characters' : 'none'}
            autoCorrect={false}
            spellCheck={false}
            direction="ltr"
            value={composition ?? value}
            selection={placement}
            onSelectionChange={({ nativeEvent }) => {
              setSelection(nativeEvent.selection)
              setPlacement(undefined)
            }}
            onChange={({ target }) => {
              if (composition !== undefined) setComposition(target.value)
              else edit(target.value, target.selectionStart)
            }}
            onFocus={() => {
              setFocused(true)
              field.onFocus()
            }}
            onBlur={() => {
              setFocused(false)
              field.onBlur()
            }}
            {...(isWeb
              ? {
                  'data-code-editor': '',
                  'aria-describedby': [editorProps['aria-describedby'], description]
                    .filter(Boolean)
                    .join(' '),
                  onCompositionStart: () => setComposition(value),
                  onCompositionEnd: (event) => {
                    setComposition(undefined)
                    edit(event.currentTarget.value, event.currentTarget.selectionStart)
                  },
                  onClick: (event) => {
                    if (
                      event.detail === 1 &&
                      event.currentTarget.selectionStart ===
                        event.currentTarget.selectionEnd
                    )
                      tap(event.nativeEvent.offsetX)
                  },
                }
              : {
                  accessibilityHint: [editorProps.accessibilityHint, hint]
                    .filter(Boolean)
                    .join('. '),
                  onPress: (event) => tap(event.nativeEvent.locationX),
                })}
            aria-invalid={invalid || editorProps['aria-invalid']}
            backgroundColor={cells ? 'transparent' : 'background'}
            borderColor={active ? 'outline-color' : 'border-color'}
            borderRadius={8}
            borderWidth={cells ? 0 : 1}
            padding={cells ? 0 : 8}
            flexGrow={1}
            minHeight={48}
            minWidth={0}
            fontSize={size}
            color={cells ? 'transparent' : 'color'}
            caretHidden={cells}
            caretColor={cells ? 'transparent' : 'color'}
            selectionColor={cells && !isWeb ? 'transparent' : undefined}
            outlineWidth={0}
          />
          {cells && (
            <View
              testID={testID && testID + '-cells'}
              data-code-cells={isWeb ? '' : undefined}
              aria-hidden
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              // Android can paint the editor's text through the gaps after paste.
              backgroundColor={isAndroid ? 'background' : undefined}
              position="absolute"
              inset={0}
              flexDirection="row"
              direction="ltr"
              gap={gap}
            >
              {Array.from({ length }, (_, index) => {
                const selected =
                  active && !collapsed && index >= cursor && index < selection.end
                const caret =
                  active && collapsed && index === Math.min(cursor, length - 1)
                return (
                  <View
                    key={index}
                    position="relative"
                    flex={1}
                    minWidth={0}
                    alignItems="center"
                    justifyContent="center"
                    backgroundColor={selected ? 'color/15' : 'background'}
                    borderColor={caret || selected ? 'outline-color' : 'border-color'}
                    borderWidth={caret || selected ? 2 : 1}
                    borderRadius={system ? (isAndroid ? 4 : isWeb ? 5 : 12) : 8}
                  >
                    <Text {...typography.text} color="color">
                      {value[index] && masked ? '•' : value[index]}
                    </Text>
                    {caret && !readOnly && (
                      <View
                        position="absolute"
                        width={2}
                        height={size + 2}
                        backgroundColor="color"
                        left={
                          cursor === length ? undefined : value[index] ? 3 : undefined
                        }
                        right={cursor === length ? 3 : undefined}
                      />
                    )}
                  </View>
                )
              })}
            </View>
          )}
        </View>
        {(invalid || isWeb) && (
          <Text id={description} display={invalid ? 'flex' : 'none'} {...fieldErrorText}>
            {hint}
          </Text>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
