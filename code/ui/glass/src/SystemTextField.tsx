import { View } from '@thestralui/core'
import { Input } from '@thestralui/input'
import type { SystemTextFieldProps } from './inputControlTypes'

export function SystemTextField({
  label,
  style,
  secureTextEntry,
  onValueChange,
  ...input
}: SystemTextFieldProps) {
  return (
    <View style={style}>
      <Input
        {...input}
        aria-label={label}
        type={secureTextEntry ? 'password' : 'text'}
        onChangeText={onValueChange}
      />
    </View>
  )
}
