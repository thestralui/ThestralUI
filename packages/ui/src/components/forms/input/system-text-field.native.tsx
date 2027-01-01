import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { type NativeSyntheticEvent } from '../../../styling/ports/native-host'
import { useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { useEditorDismissal } from './editor-dismissal.native'
import type { SystemTextFieldProps } from './input-control-types'
import { isAndroid } from '../../../runtime/environment'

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

function BoundTextField({ ref, style, onValueChange, ...props }: SystemTextFieldProps) {
  const scheme = useThemeScheme()
  const stepContext = useId()
  const { field, blur, onFocus, onBlur } = useEditorDismissal(stepContext)
  useImperativeHandle(ref, () => ({ blur }), [blur])
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const latest = useRef(0)
  const [textEventCount, acknowledge] = useState(0)
  const [height, setHeight] = useState(isAndroid ? 56 : 44)
  return (
    <Field
      ref={field}
      testID={isAndroid ? undefined : props.testID}
      accessible={false}
      configuration={{
        ...props,
        kind: 'text',
        ...(isAndroid && { dark: scheme === 'dark' }),
        stepContext,
        textEventCount,
      }}
      style={[{ width: '100%', height }, style]}
      onInputFocus={({ nativeEvent }: NativeSyntheticEvent<{ stepContext: string }>) => {
        if (mounted.current && !props.disabled && nativeEvent.stepContext === stepContext)
          onFocus()
      }}
      onInputBlur={({ nativeEvent }: NativeSyntheticEvent<{ stepContext: string }>) => {
        if (nativeEvent.stepContext === stepContext) onBlur()
      }}
      onInputSize={
        isAndroid
          ? undefined
          : ({ nativeEvent }: NativeSyntheticEvent<{ height: number }>) => {
              if (mounted.current && nativeEvent.height > 0)
                setHeight(Math.max(44, nativeEvent.height))
            }
      }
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
