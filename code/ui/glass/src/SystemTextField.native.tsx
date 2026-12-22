import { useThemeScheme } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { type NativeSyntheticEvent } from 'react-native'
import { useReducer } from 'react'
import type { SystemTextFieldProps } from './inputControlTypes'
import { getNativeCapabilities } from '@thestralui/constants'

const apple = getNativeCapabilities().platform === 'ios'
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
        ...(!apple && { dark: scheme === 'dark' }),
        revision,
      }}
      style={[{ width: '100%', height: apple ? 44 : 56 }, style]}
      onInputChange={({ nativeEvent }: NativeSyntheticEvent<{ value: string }>) => {
        if (!props.disabled) onValueChange(nativeEvent.value)
        reconcile()
      }}
    />
  )
}
