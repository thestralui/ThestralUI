import { View } from '../../../styling/types/native-view'
import { Input } from './index'
import type { SystemTextFieldProps } from './input-control-types'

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
