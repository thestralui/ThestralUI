import {
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentProps,
  type ComponentRef,
} from 'react'
import { Field, Input, styled } from 'thestralui'

export const FixtureField = styled(Field, { gap: '2' })
export const FixtureFieldLabel = styled(Field.Label, {
  fontWeight: '600',
  color: 'color-11',
})
export const FixtureFieldDescription = styled(Field.Description, {
  fontSize: '2',
  color: 'color-10',
})
export const FixtureFieldError = styled(Field.Error, { fontSize: '2', color: 'red-600' })

export function FixtureFieldInput({ ref, ...input }: ComponentProps<typeof Input>) {
  const control = Field.useFieldControl()
  const element = useRef<ComponentRef<typeof Input>>(null)
  const text = useRef(input.value ?? input.defaultValue ?? '')
  const { registerControl } = control
  const { disabled, name, required, value } = input

  useImperativeHandle(ref, () => element.current!, [])
  useEffect(() => {
    if (value !== undefined) text.current = value
  }, [value])
  useEffect(
    () =>
      registerControl({
        name,
        required,
        disabled: disabled === true,
        controlRef: element,
        inputRef: element,
        getValue: () => text.current,
      }),
    [disabled, name, registerControl, required]
  )

  return (
    <Input
      {...input}
      {...control.dataProps}
      {...control.ariaProps}
      ref={element}
      name={control.name ?? name}
      disabled={control.disabled || disabled}
      borderColor={
        control.dataProps['data-invalid'] === '' ? 'red-500' : input.borderColor
      }
      onChangeText={(next) => {
        text.current = next
        control.onChange(next)
        input.onChangeText?.(next)
      }}
      onBlur={(event) => {
        control.onBlur(text.current)
        input.onBlur?.(event)
      }}
      onFocus={(event) => {
        control.onFocus()
        input.onFocus?.(event)
      }}
    />
  )
}
