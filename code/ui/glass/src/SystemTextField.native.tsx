import { useThemeScheme } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { type NativeSyntheticEvent } from 'react-native'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { SystemTextFieldProps } from './inputControlTypes'
import { isAndroid } from '@thestralui/constants'

const Field = nativeControlView('SystemTextField')

export function SystemTextField({
  style,
  onValueChange,
  ...props
}: SystemTextFieldProps) {
  return (
    <BoundTextField
      key={props.testID}
      style={style}
      onValueChange={onValueChange}
      {...props}
    />
  )
}

function BoundTextField({ style, onValueChange, ...props }: SystemTextFieldProps) {
  const scheme = useThemeScheme()
  const stepContext = useId()
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const latest = useRef(0)
  const [textEventCount, acknowledge] = useState(0)
  return (
    <Field
      testID={props.testID}
      accessible={false}
      configuration={{
        ...props,
        kind: 'text',
        ...(isAndroid && { dark: scheme === 'dark' }),
        stepContext,
        textEventCount,
      }}
      style={[{ width: '100%', height: isAndroid ? 56 : 44 }, style]}
      onInputChange={({
        nativeEvent,
      }: NativeSyntheticEvent<{
        value: string
        stepContext?: string
        textEventCount?: number
      }>) => {
        if (
          !mounted.current ||
          (nativeEvent.stepContext != null && nativeEvent.stepContext !== stepContext)
        )
          return
        const count = nativeEvent.textEventCount ?? latest.current + 1
        if (count <= latest.current) return
        latest.current = count
        acknowledge(count)
        if (!props.disabled) onValueChange(nativeEvent.value)
      }}
    />
  )
}
