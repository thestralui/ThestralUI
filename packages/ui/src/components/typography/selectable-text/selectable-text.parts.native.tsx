import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { Text } from '../../../styling/types/native-view'
import { Input, type InputProps } from '../../forms/input'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { useState } from 'react'
import {
  processColor,
  StyleSheet,
  type NativeSyntheticEvent,
  type TextProps,
} from '../../../styling/ports/native-host'
import type { SelectableTextProps } from './selectable-text.types'

const Label = nativeControlView('SelectableText')

type Size = { width: number; height: number }

// Let Text resolve tokens, typography and interaction props before handing the
// actual text to MaterialTextView. Android owns the selection and action mode.
function AndroidSelectableText({
  style,
  children,
  allowFontScaling,
  numberOfLines,
  accessible,
  selectable = true,
  accessibilityLabel,
  testID,
  ...props
}: TextProps) {
  const [natural, setNatural] = useState<Size>()
  const {
    color,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textAlign,
    includeFontPadding,
    letterSpacing,
    lineHeight,
    ...layout
  } = StyleSheet.flatten(style) ?? {}
  return (
    <Label
      {...props}
      accessible={false}
      testID={testID}
      identifier={testID}
      label={accessibilityLabel}
      selectable={selectable}
      text={children}
      ink={processColor(color)}
      size={fontSize}
      align={textAlign}
      fontFamily={fontFamily}
      typography={{
        weight: fontWeight?.toString(),
        italic: fontStyle === 'italic',
        includeFontPadding,
        spacing: letterSpacing,
        lineHeight,
        lines: numberOfLines,
        scaling: allowFontScaling !== false,
        accessible: accessible !== false,
      }}
      onIntrinsicSize={({ nativeEvent }: NativeSyntheticEvent<Size>) =>
        setNatural({ width: nativeEvent.width, height: nativeEvent.height })
      }
      style={[
        { maxWidth: '100%' },
        natural ?? { width: '100%', height: fontSize ?? 14 },
        layout,
      ]}
    />
  )
}

export function SelectableText({ children, ...props }: SelectableTextProps) {
  return getNativeCapabilities().platform === 'ios' ? (
    <Input
      color="color"
      {...(props as InputProps)}
      multiline
      readOnly
      scrollEnabled={false}
      accessibilityRole={props.accessibilityRole ?? 'text'}
      contextMenuHidden={false}
      value={children}
    />
  ) : (
    <Text {...props} render={<AndroidSelectableText />}>
      {children}
    </Text>
  )
}
