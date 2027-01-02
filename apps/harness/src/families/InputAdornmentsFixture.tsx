import { useRef, useState, type ComponentRef } from 'react'
import { Button, Field, Form, Input, Label, Text, YStack, isWeb } from 'thestralui'
import { NumberField } from 'thestralui/number-field'

export function InputAdornmentsFixture() {
  const next = useRef<ComponentRef<typeof Input>>(null)
  const [shown, setShown] = useState(false)
  const [distance, setDistance] = useState('12')
  const [result, setResult] = useState('No changes saved')
  return (
    <Form<{ distance: string; duration: string }>
      gap={18}
      onSubmit={({ distance, duration }) => setResult(`${distance} km · ${duration} min`)}
    >
      <YStack gap={6}>
        <Label htmlFor="route-password">Password</Label>
        <Input
          id="route-password"
          testID="adorn-password"
          native
          aria-label="Password"
          type={shown ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          {...(!isWeb && {
            returnKeyType: 'next',
            submitBehavior: 'submit',
            onSubmitEditing: () => next.current?.focus(),
          })}
          action={{
            label: shown ? 'Hide password' : 'Show password',
            onPress: () => setShown((current) => !current),
          }}
        />
      </YStack>
      <Field name="distance" gap={6}>
        <Field.Label>Distance in kilometres</Field.Label>
        <Input
          testID="adorn-distance"
          ref={next}
          native={false}
          prefix="About"
          suffix="km"
          inputMode="decimal"
          value={distance}
          required
          onChangeText={setDistance}
          action={{ label: 'Clear', onPress: () => setDistance(''), disabled: !distance }}
        />
        <Field.Error />
      </Field>
      <Field name="duration" direction="rtl" gap={6}>
        <Field.Label>المدة بالدقائق</Field.Label>
        <NumberField
          testID="adorn-rtl"
          native
          label="المدة بالدقائق"
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          prefix="نحو"
          suffix="دقيقة"
          min="0"
          defaultValue="30"
        />
      </Field>
      <Form.Trigger asChild>
        <Button testID="adorn-save">Save route</Button>
      </Form.Trigger>
      <Text testID="adorn-result">{result}</Text>
    </Form>
  )
}
