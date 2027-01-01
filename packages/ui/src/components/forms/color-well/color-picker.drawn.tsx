'use client'
import { useState, type ComponentType, type ReactElement } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ChoiceSurface, useChoiceDraft } from '../../overlays/presentation/choice-surface'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.skin'
import { Slider } from '../slider/slider.skin'
import { channel, opaqueHex, replaceChannel } from './color-picker.model'
import type { ColorPickerProps } from './color-picker.types'
import type { SystemColorWellProps } from './system-color-well.types'

const black = '#000000'
function Swatch({ color, testID }: { color: string; testID?: string }) {
  return (
    <View
      testID={testID}
      aria-hidden
      accessible={false}
      width={32}
      height={32}
      borderRadius={8}
      borderWidth={1}
      borderColor="color"
      backgroundColor={color || 'transparent'}
    />
  )
}
export function SameStyleColorPicker(props: Omit<ColorPickerProps, 'native'>) {
  return <ColorPickerBody {...props} />
}
export function ColorPickerBody({
  Host,
  ...props
}: ColorPickerProps & { Host?: ComponentType<SystemColorWellProps> }) {
  const { label, testID, typographyRole, androidFitContent = false } = props
  const material = isAndroid && !isWeb
  const direction = useDirection(props.direction)
  const type = useControlTypography(typographyRole ?? 'body')
  const invalid = useLeafMessage(
    'color.invalid',
    'Use # followed by six hexadecimal digits'
  )
  const [initial] = useState(props.defaultValue ?? black)
  const field = useValueField<string, ThestralUIElement>(
    {
      ...props,
      value: props.value === undefined ? undefined : opaqueHex(props.value),
      defaultValue: opaqueHex(initial),
    },
    black,
    {
      onAccept: () => {
        if (!Host && !isWeb) performHaptic('selection')
      },
    }
  )
  const { value, disabled, readOnly, editorProps, controlRef, onFocus, onBlur } = field
  const code = value || (props.value ?? initial)
  const spoken = label + ', ' + (direction === 'rtl' ? '\u2066' + code + '\u2069' : code)
  const text = (
    <Text
      {...type.text}
      testID={testID && testID + '-code'}
      color="color"
      direction="ltr"
      unicodeBidi={isWeb ? 'isolate' : undefined}
      userSelect="text"
    >
      {code}
    </Text>
  )
  const summary = (
    <>
      <Swatch color={value} />
      {text}
    </>
  )
  function change(raw: string) {
    const color = opaqueHex(raw)
    if (!color || disabled || readOnly) return
    if (!isWeb && Host) onFocus()
    field.setValue(color)
    if (!isWeb && Host) onBlur()
  }
  return (
    <FieldBoundary>
      <View style={props.style} direction={direction} gap={6}>
        {readOnly ? (
          <View
            {...editorProps}
            testID={testID}
            ref={controlRef}
            tabIndex={0}
            flexDirection="row"
            gap={10}
            alignItems="center"
          >
            {summary}
          </View>
        ) : Host ? (
          <View
            {...editorProps}
            ref={controlRef}
            role="group"
            tabIndex={-1}
            gap={10}
            flexDirection={material ? 'column' : 'row'}
            flexWrap={material ? 'nowrap' : 'wrap'}
            alignItems={material ? 'stretch' : 'center'}
          >
            <Host
              label={label}
              direction={direction}
              testID={testID}
              androidFitContent={androidFitContent}
              typographyRole={typographyRole}
              value={value || black}
              disabled={disabled}
              onValueChange={change}
            />
            {!value ? (
              <View flexDirection="row" gap={10} alignItems="center">
                {summary}
              </View>
            ) : (
              !material && text
            )}
          </View>
        ) : (
          <SameStyle>
            <DrawnColorPicker
              {...props}
              direction={direction}
              disabled={disabled}
              code={code}
              change={change}
              invalid={invalid}
              onFocus={onFocus}
              onBlur={onBlur}
              trigger={(open) => (
                <PresentationButton
                  {...editorProps}
                  onBlur={() => {
                    if (!open) onBlur()
                  }}
                  testID={testID}
                  ref={controlRef}
                  accessibilityLabel={spoken}
                  aria-label={spoken}
                  gap={10}
                  borderWidth={1}
                  borderColor="border-color"
                  paddingHorizontal={12}
                  paddingVertical={6}
                  alignSelf="flex-start"
                  opacity={disabled ? 0.5 : 1}
                >
                  {summary}
                </PresentationButton>
              )}
            />
          </SameStyle>
        )}
        {!value && (
          <Text role="alert" color="color">
            {invalid}
          </Text>
        )}
      </View>
    </FieldBoundary>
  )
}

type Draft = { owner: string; text: string; preview: string }
function DrawnColorPicker({
  code,
  change,
  trigger,
  disabled,
  label,
  direction,
  locale,
  invalid,
  testID,
  onFocus,
  onBlur,
  typographyRole,
}: ColorPickerProps & {
  code: string
  change: (color: string) => void
  trigger: (open: boolean) => ReactElement
  invalid: string
}) {
  const original = opaqueHex(code)
  const seed = original || black
  const choice = useChoiceDraft<Draft>(
    { owner: code, text: seed, preview: seed },
    (d) => change(d.text),
    {
      disabled,
      onFocus,
      onBlur,
      valid: (d) => !!opaqueHex(d.text),
      equals: (a, b) => a.owner === b.owner && a.text === b.text,
    }
  )
  const { draft, setDraft } = choice
  const type = useControlTypography(typographyRole ?? 'body')
  const format = numberFormat({}, locale ?? (isWeb ? pageLanguage() : undefined))
  const hex = useLeafMessage('color.hex', 'Hex color')
  const labels = [
    useLeafMessage('color.red', 'Red'),
    useLeafMessage('color.green', 'Green'),
    useLeafMessage('color.blue', 'Blue'),
  ]
  const malformed = !opaqueHex(draft.text)
  function edit(text: string) {
    setDraft({ owner: code, text, preview: opaqueHex(text) || draft.preview })
  }
  if (!useDrawnControl('SystemColorPicker', 'ColorPicker')) return null
  return (
    <ChoiceSurface
      {...choice}
      label={label}
      direction={direction}
      testID={testID}
      trigger={trigger(choice.open)}
      onApply={() => {
        // Applying the repair seed is an edit even before the first keystroke.
        if (!original) setDraft({ ...draft, owner: seed })
        choice.onApply()
      }}
    >
      <View gap={8}>
        <View flexDirection="row" alignItems="center" gap={8}>
          {!!original && original !== draft.preview && <Swatch color={original} />}
          <Swatch color={draft.preview} testID={testID && testID + '-preview'} />
          <Text
            {...type.text}
            color="color"
            direction="ltr"
            unicodeBidi={isWeb ? 'isolate' : undefined}
          >
            {draft.preview}
          </Text>
        </View>
        <Text {...type.text} color="color">
          {hex}
        </Text>
        <Input
          testID={testID && testID + '-hex'}
          native={false}
          accessibilityLabel={hex}
          aria-label={hex}
          direction="ltr"
          unicodeBidi={isWeb ? 'isolate' : undefined}
          autoCorrect={false}
          autoCapitalize="none"
          enterKeyHint="done"
          spellCheck={false}
          value={draft.text}
          onChangeText={edit}
          aria-invalid={malformed}
        />
        {malformed && (
          <Text role="alert" color="color">
            {invalid}
          </Text>
        )}
      </View>
      {labels.map((title, i) => {
        const n = channel(draft.preview, i)
        const name = ['red', 'green', 'blue'][i]
        const number = format.format(n)
        return (
          <View key={name} gap={4}>
            <View
              flexDirection="row"
              alignItems="center"
              gap={8}
              flexWrap="wrap"
              justifyContent="space-between"
            >
              <Text {...type.text} color="color">
                {title}
              </Text>
              <Text {...type.text} color="color" direction="ltr">
                {number}
              </Text>
            </View>
            <Slider
              native={false}
              dir={direction}
              value={[n]}
              min={0}
              max={255}
              step={1}
              onValueChange={([next]) => edit(replaceChannel(draft.preview, i, next))}
            >
              <Slider.Track backgroundColor="border-color">
                <Slider.TrackActive />
              </Slider.Track>
              <Slider.Thumb
                index={0}
                circular
                testID={testID && testID + '-' + name}
                aria-label={title}
                accessibilityLabel={title}
                aria-valuetext={number}
              />
            </Slider>
          </View>
        )
      })}
    </ChoiceSurface>
  )
}
