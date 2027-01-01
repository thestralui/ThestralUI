'use client'
import { useMemo, useState, type ComponentType } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { Adapt } from '../../../behaviors/layering/adapt/Adapt'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { containsTarget } from '../../../runtime/overlay/roving'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { DrawnControlSymbol } from '../../media/icon/drawn-control-symbol'
import { ChoiceSurface } from '../../overlays/presentation/choice-surface'
import { Sheet } from '../../overlays/sheet/sheet.skin'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { RadioGroup } from '../radio-group/radio-group.skin'
import { ChoiceWheel } from './choice-wheel'
import { PickerList } from './picker-list'
import { pickerOptions } from './picker.model'
import type { PickerProps } from './picker.types'
import { Select } from './select.skin'
import type { SystemPickerProps } from './system-picker.types'

type Choices = SystemPickerProps & {
  placeholder: string
  summary: string
  locale?: string
  onOpenChange: (open: boolean) => void
}
export function SameStylePicker(props: Omit<PickerProps, 'native'>) {
  return <PickerBody {...props} />
}

function DrawnChoices(props: Choices) {
  const {
    presentation,
    value,
    label,
    options,
    onValueChange,
    testID,
    disabled,
    direction,
    fullWidth,
    placeholder,
    summary,
    onOpenChange,
  } = props
  const type = useControlTypography(props.typographyRole ?? 'body')
  if (!useDrawnControl('SystemPicker', 'Picker')) return null
  if (presentation === 'wheel') return <ChoiceWheel {...props} />
  if (presentation === 'inline') {
    if (options.length > 50) return <PickerList {...props} />
    return (
      <RadioGroup
        native={false}
        dir={direction}
        aria-label={label}
        testID={testID}
        orientation="vertical"
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
      >
        {options.map((item) => (
          <RadioGroup.Item
            key={item.value}
            value={item.value}
            testID={item.testID}
            disabled={!!item.disabled || disabled}
            activeTheme={null}
            aria-label={item.label}
            accessibilityLabel={item.label}
            size={false}
            width="100%"
            minHeight={48}
            flexDirection="row"
            gap={12}
            paddingHorizontal={12}
            borderWidth={0}
            borderRadius={8}
            justifyContent="flex-start"
            opacity={item.disabled ? 0.45 : 1}
            backgroundColor={
              item.value === value ? 'color/10' : 'background hover:background-hover'
            }
          >
            <View
              width={20}
              height={20}
              alignItems="center"
              justifyContent="center"
              borderWidth={props.inlineIndicator === 'radio' ? 1 : 0}
              borderRadius={10}
              borderColor="color"
            >
              {item.value === value &&
                (props.inlineIndicator === 'radio' ? (
                  <View width={10} height={10} borderRadius={5} backgroundColor="color" />
                ) : (
                  <DrawnControlSymbol name="check" size={18} />
                ))}
            </View>
            <Text {...type.text} flexShrink={1} color="color">
              {item.label}
            </Text>
          </RadioGroup.Item>
        ))}
      </RadioGroup>
    )
  }
  return (
    <Select
      native={false}
      dir={direction}
      value={value}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
      renderValue={() => summary}
    >
      <Select.Trigger
        testID={testID}
        disabled={disabled}
        aria-label={label}
        accessibilityLabel={label}
        width={fullWidth ? '100%' : 'auto'}
        maxWidth="100%"
        gap={10}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon />
      </Select.Trigger>
      <Adapt platform="native" when>
        <Sheet
          native={false}
          modal
          snapPoints={[65]}
          dismissOnSnapToBottom
          moveOnKeyboardChange
        >
          <Sheet.Overlay />
          <Sheet.Container>
            <Sheet.Background />
            <Adapt.Contents />
          </Sheet.Container>
        </Sheet>
      </Adapt>
      <Select.Content>
        <Select.Viewport maxHeight={320}>
          {options.map((item) => (
            <Select.Item
              key={item.value}
              value={item.value}
              testID={item.testID}
              disabled={item.disabled}
              opacity={item.disabled ? 0.45 : 1}
            >
              <Select.ItemText>{item.label}</Select.ItemText>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}

export function PickerBody({
  Host,
  ...props
}: PickerProps & { Host?: ComponentType<SystemPickerProps & { placeholder: string }> }) {
  const {
    label,
    options: source,
    presentation = 'menu',
    testID,
    fullWidth,
    typographyRole,
    androidInlineColumns = 1,
    inlineIndicator = 'checkmark',
    loading,
    error,
    locale,
  } = props
  const options = useMemo(
    () => pickerOptions(source, process.env.NODE_ENV !== 'production'),
    [source]
  )
  const direction = useDirection(props.direction)
  const first = options.find((item) => !item.disabled)
  const [previous, setPrevious] = useState<typeof first>(undefined)
  const {
    value,
    setValue,
    disabled: fieldDisabled,
    readOnly,
    groupProps,
    controlRef,
    onFocus,
    onBlur,
  } = useValueField<string, ThestralUIElement>(props, first?.value ?? '', {
    resolve: (key) =>
      ((loading || error) && previous?.value === key) ||
      options.some((item) => item.value === key && !item.disabled)
        ? key
        : '',
    onAccept: () => {
      if (!Host && !isWeb) performHaptic('selection')
    },
  })
  const selected = options.find((item) => item.value === value && !item.disabled)
  const type = useControlTypography(typographyRole ?? 'body')
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const placeholder = useLeafMessage('select.placeholder', 'Select an option')
  const busy = useLeafMessage('kit.loading', 'Loading')
  const [open, setOpen] = useState(false)
  const status = error || (loading ? busy : undefined)
  if (
    !status &&
    (previous?.value !== selected?.value || previous?.label !== selected?.label)
  )
    setPrevious(selected)
  const summary =
    selected?.label ??
    (status && previous?.value === value ? previous.label : undefined) ??
    (first ? placeholder : empty)
  const disabled = fieldDisabled || readOnly || !!status || !first
  const listDialog =
    (!isWeb && !!Host && !selected) ||
    (!Host && presentation === 'menu' && options.length > 50)
  const changeOpen = useEvent((next: boolean) => {
    if (next && disabled) return
    setOpen(next)
    if (next) onFocus()
    else onBlur()
  })
  useIsomorphicLayoutEffect(() => {
    if (open && disabled) changeOpen(false)
  }, [disabled, open, changeOpen])
  const change = useEvent((next: string) => {
    if (disabled || !options.some((row) => row.value === next && !row.disabled)) return
    if (!isWeb) onFocus()
    setValue(next)
    if (listDialog) changeOpen(false)
    else if (!isWeb && !open) onBlur()
  })
  const common = {
    label,
    testID,
    options,
    locale,
    disabled,
    direction,
    fullWidth,
    typographyRole,
    androidInlineColumns,
    inlineIndicator,
    presentation,
    value: selected?.value ?? '',
    onValueChange: change,
    placeholder,
  }
  return (
    <FieldBoundary>
      <View
        {...groupProps}
        aria-disabled={disabled || undefined}
        onFocus={onFocus}
        ref={controlRef}
        role="group"
        tabIndex={-1}
        gap={6}
        style={props.style}
        direction={direction}
        alignSelf={fullWidth || presentation !== 'menu' ? 'stretch' : 'flex-start'}
        maxWidth="100%"
        aria-busy={!!loading && !error}
        onBlur={(e) => {
          if (!open && (!isWeb || !containsTarget(e.currentTarget, e.relatedTarget)))
            onBlur()
        }}
      >
        {status || !first || readOnly ? (
          <Text {...type.text} testID={testID} color="color" userSelect="text">
            {summary}
          </Text>
        ) : listDialog ? (
          <ChoiceSurface
            label={label}
            testID={testID}
            direction={direction}
            open={open}
            onOpenChange={changeOpen}
            trigger={
              <PresentationButton
                testID={testID}
                disabled={disabled}
                aria-label={label}
                accessibilityLabel={label + ', ' + summary}
                paddingHorizontal={14}
                borderWidth={1}
                borderColor="border-color"
              >
                <Text {...type.text} color="color">
                  {summary}
                </Text>
              </PresentationButton>
            }
          >
            <PickerList {...common} testID={testID && testID + '-list'} />
          </ChoiceSurface>
        ) : Host ? (
          <Host {...common} />
        ) : (
          <SameStyle>
            <DrawnChoices {...common} summary={summary} onOpenChange={changeOpen} />
          </SameStyle>
        )}
        {!!status && (
          <Text role={error ? 'alert' : 'status'} color="color">
            {status}
          </Text>
        )}
      </View>
    </FieldBoundary>
  )
}
