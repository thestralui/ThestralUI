import { Text } from '@thestralui/core'
import { Input, type InputProps } from '@thestralui/input'
import type { SelectableTextProps } from './interactionTypes'
import { isSystemGlassPlatform } from './nativeAppearance'

export function SelectableText({ children, ...props }: SelectableTextProps) {
  // Pass typography directly to the input so native line metrics resolve only once.
  return isSystemGlassPlatform() ? (
    <Input
      {...(props as InputProps)}
      multiline
      readOnly
      scrollEnabled={false}
      accessibilityRole={props.accessibilityRole ?? 'text'}
      contextMenuHidden={false}
      value={children}
    />
  ) : (
    <Text {...props} userSelect="text">
      {children}
    </Text>
  )
}
