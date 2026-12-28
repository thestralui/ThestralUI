import { type ComponentRef, useEffect, useRef, useState } from 'react'
import { Button, Field, Form, Input, Text } from 'thestralui'

export const summary = 'Submit a named field and display its value.'
export const variants =
  'Use onSubmit validation for a short form or onBlur for field-by-field feedback.'
export const accessibility =
  'Use a labeled, required input and a submit button so the form also works from the keyboard.'

function RouteInput() {
  const { ariaProps, name, registerControl, onChange, onBlur, onFocus } =
    Field.useFieldControl()
  const input = useRef<ComponentRef<typeof Input>>(null)
  const initialRoute = 'Fern ridge'
  const value = useRef(initialRoute)
  useEffect(
    () =>
      registerControl({
        controlRef: input,
        inputRef: input,
        getValue: () => value.current,
        required: true,
      }),
    [registerControl]
  )
  return (
    <Input
      {...ariaProps}
      ref={input}
      name={name}
      defaultValue={initialRoute}
      required
      onChangeText={(text) => {
        value.current = text
        onChange(text)
      }}
      onFocus={onFocus}
      onBlur={() => onBlur()}
    />
  )
}

export default function Example() {
  const [saved, setSaved] = useState('')
  return (
    <Form<{ route: string }> onSubmit={(values) => setSaved(values.route)} gap={12}>
      <Field name="route" gap={6}>
        <Field.Label>Survey route</Field.Label>
        <RouteInput />
        <Field.Error />
      </Field>
      <Button type="submit">Save route</Button>
      <Text role="status">{saved && `Saved route: ${saved}`}</Text>
    </Form>
  )
}
