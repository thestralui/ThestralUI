import { useContext, useState } from 'react'
import { FixtureFieldInput } from '../usecases/FieldFixtureParts'
import {
  FormContext as PackageFormContext,
  FormFrame as PackageFormFrame,
  FormProvider as PackageFormProvider,
  FormRegistryContext as PackageFormRegistryContext,
  FormTrigger as PackageFormTrigger,
} from '@thestralui/ui/components/forms/form/index'
import {
  FormContext as UiFormContext,
  FormFrame as UiFormFrame,
  FormProvider as UiFormProvider,
  FormRegistryContext as UiFormRegistryContext,
  FormTrigger as UiFormTrigger,
} from 'thestralui/unstyled'
import {
  FormContext as BundleFormContext,
  FormFrame as BundleFormFrame,
  FormProvider as BundleFormProvider,
  FormRegistryContext as BundleFormRegistryContext,
  FormTrigger as BundleFormTrigger,
  Button,
  Field,
  Form,
  Text,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    FormContext: PackageFormContext,
    FormFrame: PackageFormFrame,
    FormProvider: PackageFormProvider,
    FormRegistryContext: PackageFormRegistryContext,
    FormTrigger: PackageFormTrigger,
  },
  {
    label: 'UI',
    FormContext: UiFormContext,
    FormFrame: UiFormFrame,
    FormProvider: UiFormProvider,
    FormRegistryContext: UiFormRegistryContext,
    FormTrigger: UiFormTrigger,
  },
  {
    label: 'Bundle',
    FormContext: BundleFormContext,
    FormFrame: BundleFormFrame,
    FormProvider: BundleFormProvider,
    FormRegistryContext: BundleFormRegistryContext,
    FormTrigger: BundleFormTrigger,
  },
]

type Parts = (typeof variants)[number]

function ContactActions({
  FormContext,
  FormProvider,
  FormRegistryContext,
  FormTrigger,
}: Parts) {
  const { getValues } = useContext(FormRegistryContext)
  const { onSubmit } = FormContext.useStyledContext()
  const [preview, setPreview] = useState('')
  return (
    <YStack gap="2">
      <FormProvider
        scope="contact-preview"
        onSubmit={() => setPreview(String(getValues().name || 'No name yet'))}
      >
        <FormTrigger scope="contact-preview" asChild>
          <Button>Preview name</Button>
        </FormTrigger>
      </FormProvider>
      {preview !== '' && <Text>Preview · {preview}</Text>}
      <Button onPress={onSubmit}>Save contact</Button>
    </YStack>
  )
}

export function FormDemoFixture() {
  const [saved, setSaved] = useState('')
  return (
    <DemoVariants title="Save a contact" variants={variants}>
      {(parts) => {
        const { FormFrame } = parts
        return (
          <Form asChild onSubmit={(values) => setSaved(String(values.name))}>
            <FormFrame gap="3">
              <Field
                name="name"
                validate={(value) =>
                  String(value ?? '').trim() ? null : 'Enter a name.'
                }
              >
                <Field.Label>Contact name</Field.Label>
                <FixtureFieldInput placeholder="Contact name" />
                <Field.Error />
              </Field>
              <ContactActions {...parts} />
              {saved !== '' && <Text>Saved {saved}</Text>}
            </FormFrame>
          </Form>
        )
      }}
    </DemoVariants>
  )
}
