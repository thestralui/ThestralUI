import { useThemeScheme } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { type NativeSyntheticEvent } from 'react-native'
import { useReducer } from 'react'
import type { SystemTextFieldProps } from './inputControlTypes'
import { isAndroid } from '@thestralui/constants'

const Field = nativeControlView('SystemTextField')

export function SystemTextField({
  style,
  onValueChange,
  ...props
}: SystemTextFieldProps) {
  const scheme = useThemeScheme()
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  return (
    <Field
      testID={props.testID}
      accessible={false}
      configuration={{
        ...props,
        kind: 'text',
        ...(isAndroid && { dark: scheme === 'dark' }),
        revision,
      }}
      style={[{ width: '100%', height: isAndroid ? 56 : 44 }, style]}
      onInputChange={({ nativeEvent }: NativeSyntheticEvent<{ value: string }>) => {
        if (!props.disabled) onValueChange(nativeEvent.value)
        reconcile()
      }}
    />
  )
}
