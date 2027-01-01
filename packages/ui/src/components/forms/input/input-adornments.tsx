import { useContext } from 'react'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { resolveSizing } from '../../../styling/resolveSizing'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { Text, View } from '../../../styling/types/native-view'
import { Button } from '../../actions/button/button.skin'
import { nativeControlTarget } from '../../native-control-target'
import { FieldControlContext } from '../field/field-context'
import { Input as Editor } from './input.parts'
import type { InputProps, InputSize } from './input.skin'

export type InputAdornments = {
  /** Decorative text at the logical start. Include meaningful units in the label. */
  prefix?: string
  /** Decorative text at the logical end. */
  suffix?: string
  /** A separate, keyboard-accessible button that never submits the form. */
  action?: { label: string; onPress: () => void; disabled?: boolean }
}

const layoutKeys = {
  width: true,
  height: true,
  maxWidth: true,
  maxHeight: true,
  minWidth: true,
  minHeight: true,
  alignSelf: true,
  flex: true,
  flexBasis: true,
  flexShrink: true,
  flexGrow: true,
  margin: true,
  marginHorizontal: true,
  marginVertical: true,
  marginTop: true,
  marginBottom: true,
  marginInline: true,
  marginLeft: true,
  marginRight: true,
  backgroundColor: true,
  borderColor: true,
  borderWidth: true,
  borderRadius: true,
} as const

export function AdornedInput({
  prefix,
  suffix,
  action,
  size,
  ...rest
}: InputProps & { ref?: React.Ref<React.ComponentRef<typeof Editor>> }) {
  const [layout, editor] = splitStyleProps(rest, { filter: layoutKeys })
  const system = !!shouldRenderNativePlatform(editor.native)
  const field = useContext(FieldControlContext)
  const disabled =
    useConfiguration().fieldsetDisabled ||
    field.disabled ||
    !!editor.disabled ||
    !!editor.inert
  const large = useAccessibleLayout()
  const direction = useDirection(
    editor.direction === 'rtl' ? 'rtl' : editor.direction === 'ltr' ? 'ltr' : undefined
  )
  const preset = resolveSizing(
    typeof size === 'string' || typeof size === 'boolean' ? (size as InputSize) : true
  )
  const fontSize = editor.fontSize ?? preset?.fontSize
  const padding = preset?.paddingInline ?? 8
  const actionDisabled = disabled || !!action?.disabled
  const unit = (text?: string) =>
    text ? (
      <Text
        aria-hidden
        accessible={false}
        color="color-10"
        fontSize={fontSize}
        flexShrink={1}
      >
        {text}
      </Text>
    ) : null
  return (
    <View
      direction={direction}
      flexDirection={large ? 'column' : 'row'}
      flexWrap="wrap"
      alignItems={large ? 'stretch' : 'center'}
      minWidth={0}
      minHeight={nativeControlTarget.minimum}
      gap={6}
      paddingInlineStart={padding}
      paddingInlineEnd={action ? 2 : padding}
      backgroundColor="background"
      borderWidth={1}
      borderColor={
        disabled
          ? 'border-color-disabled'
          : 'border-color focus-within:border-color-focus'
      }
      borderRadius={system && isAndroid ? 4 : (preset?.radius ?? 8)}
      outlineStyle="focus-within:solid"
      outlineColor="focus-within:outline-color"
      outlineWidth="focus-within:2px"
      outlineOffset="focus-within:1px"
      opacity={disabled ? 0.6 : 1}
      {...layout}
    >
      <View
        direction={direction}
        flexDirection={large ? 'column' : 'row'}
        alignItems={large ? 'stretch' : 'center'}
        flexGrow={1}
        flexBasis={large ? 'auto' : 112}
        minWidth={0}
        maxWidth="100%"
        gap={8}
      >
        {unit(prefix)}
        <Editor
          color="color"
          fontFamily="body"
          placeholderTextColor="placeholder-color"
          fontSize={fontSize}
          {...editor}
          disabled={disabled}
          native={system}
          direction={
            editor.inputMode === 'decimal' || editor.inputMode === 'tel'
              ? 'ltr'
              : direction
          }
          flex={large ? undefined : 1}
          minWidth={0}
          minHeight={Math.max(36, nativeControlTarget.minimum)}
          paddingInline={0}
          paddingBlock={preset?.paddingBlock ?? 6}
          borderWidth={0}
          outlineStyle="none"
          outlineWidth={0}
          backgroundColor="transparent"
        />
        {unit(suffix)}
      </View>
      {action && (
        <Button
          native={system}
          variant="quiet"
          type="button"
          maxWidth="100%"
          disabled={actionDisabled}
          onMouseDown={isWeb ? (event) => event.preventDefault() : undefined}
          onPress={() => {
            if (!actionDisabled) action.onPress()
          }}
        >
          {action.label}
        </Button>
      )}
    </View>
  )
}
