import { useImperativeHandle, useRef } from 'react'
import { View } from '../../../styling/types/native-view'
import { Input } from './index'
import type { SystemTextFieldProps } from './input-control-types'

export function SystemTextField({
  ref,
  label,
  style,
  secureTextEntry,
  onValueChange,
  ...input
}: SystemTextFieldProps) {
  const field = useRef<React.ComponentRef<typeof Input>>(null)
  useImperativeHandle(ref, () => ({ blur: () => field.current?.blur() }), [])
  return (
    <View style={style}>
      <Input
        ref={field}
        {...input}
        aria-label={label}
        type={secureTextEntry ? 'password' : (input.type ?? 'text')}
        onChangeText={onValueChange}
      />
    </View>
  )
}
