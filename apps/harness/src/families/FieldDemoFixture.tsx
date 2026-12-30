import { useContext } from 'react'
import { FixtureFieldInput } from '../usecases/FieldFixtureParts'
import {
  Field as PackageField,
  FieldControlContext as PackageFieldControlContext,
  FieldControlProvider as PackageFieldControlProvider,
  FieldDescriptionFrame as PackageFieldDescriptionFrame,
  FieldErrorFrame as PackageFieldErrorFrame,
  FieldFrame as PackageFieldFrame,
  FieldItemFrame as PackageFieldItemFrame,
  FieldLabelFrame as PackageFieldLabelFrame,
  FieldStateContext as PackageFieldStateContext,
  FieldStyledContext as PackageFieldStyledContext,
} from '@thestralui/ui/components/forms/field/index'
import {
  Field as UiField,
  FieldControlContext as UiFieldControlContext,
  FieldControlProvider as UiFieldControlProvider,
  FieldDescriptionFrame as UiFieldDescriptionFrame,
  FieldErrorFrame as UiFieldErrorFrame,
  FieldFrame as UiFieldFrame,
  FieldItemFrame as UiFieldItemFrame,
  FieldLabelFrame as UiFieldLabelFrame,
  FieldStateContext as UiFieldStateContext,
  FieldStyledContext as UiFieldStyledContext,
} from 'thestralui/unstyled'
import {
  Field as BundleField,
  FieldControlContext as BundleFieldControlContext,
  FieldControlProvider as BundleFieldControlProvider,
  FieldDescriptionFrame as BundleFieldDescriptionFrame,
  FieldErrorFrame as BundleFieldErrorFrame,
  FieldFrame as BundleFieldFrame,
  FieldItemFrame as BundleFieldItemFrame,
  FieldLabelFrame as BundleFieldLabelFrame,
  FieldStateContext as BundleFieldStateContext,
  FieldStyledContext as BundleFieldStyledContext,
  Text,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Field: PackageField,
    FieldControlContext: PackageFieldControlContext,
    FieldControlProvider: PackageFieldControlProvider,
    FieldDescriptionFrame: PackageFieldDescriptionFrame,
    FieldErrorFrame: PackageFieldErrorFrame,
    FieldFrame: PackageFieldFrame,
    FieldItemFrame: PackageFieldItemFrame,
    FieldLabelFrame: PackageFieldLabelFrame,
    FieldStateContext: PackageFieldStateContext,
    FieldStyledContext: PackageFieldStyledContext,
  },
  {
    label: 'UI',
    Field: UiField,
    FieldControlContext: UiFieldControlContext,
    FieldControlProvider: UiFieldControlProvider,
    FieldDescriptionFrame: UiFieldDescriptionFrame,
    FieldErrorFrame: UiFieldErrorFrame,
    FieldFrame: UiFieldFrame,
    FieldItemFrame: UiFieldItemFrame,
    FieldLabelFrame: UiFieldLabelFrame,
    FieldStateContext: UiFieldStateContext,
    FieldStyledContext: UiFieldStyledContext,
  },
  {
    label: 'Bundle',
    Field: BundleField,
    FieldControlContext: BundleFieldControlContext,
    FieldControlProvider: BundleFieldControlProvider,
    FieldDescriptionFrame: BundleFieldDescriptionFrame,
    FieldErrorFrame: BundleFieldErrorFrame,
    FieldFrame: BundleFieldFrame,
    FieldItemFrame: BundleFieldItemFrame,
    FieldLabelFrame: BundleFieldLabelFrame,
    FieldStateContext: BundleFieldStateContext,
    FieldStyledContext: BundleFieldStyledContext,
  },
]

type Parts = (typeof variants)[number]

function ProfileEditor({
  FieldControlContext,
  FieldControlProvider,
  FieldDescriptionFrame,
  FieldErrorFrame,
  FieldItemFrame,
  FieldLabelFrame,
  FieldStateContext,
  FieldStyledContext,
}: Parts) {
  const control = useContext(FieldControlContext)
  const { error, value } = useContext(FieldStateContext)
  const { focused } = FieldStyledContext.useStyledContext()
  const hint = 'Use at least three letters.'
  return (
    <FieldItemFrame gap="2">
      <FieldLabelFrame
        htmlFor={control.ariaProps.id}
        fontWeight={focused ? '700' : '500'}
      >
        Profile name
      </FieldLabelFrame>
      <FieldControlProvider
        value={{
          ...control,
          ariaProps: {
            ...control.ariaProps,
            'aria-describedby': error ? 'profile-error' : 'profile-hint',
            accessibilityHint: error || hint,
          },
        }}
      >
        <FixtureFieldInput aria-label="Profile name" placeholder="Your name" />
      </FieldControlProvider>
      <FieldDescriptionFrame id="profile-hint">{hint}</FieldDescriptionFrame>
      {error ? (
        <FieldErrorFrame id="profile-error" role="alert" color="red-600">
          {error}
        </FieldErrorFrame>
      ) : (
        <Text>{value ? 'Welcome, ' + String(value) : 'No name entered'}</Text>
      )}
    </FieldItemFrame>
  )
}

export function FieldDemoFixture() {
  return (
    <DemoVariants title="Pick a profile name" variants={variants}>
      {(parts) => {
        const { Field, FieldFrame } = parts
        return (
          <FieldFrame bg="color-2" borderRadius="3" p="3">
            <Field
              name="profile"
              validationMode="onChange"
              validate={(value) =>
                String(value ?? '').trim().length < 3 ? 'That name is too short.' : null
              }
            >
              <ProfileEditor {...parts} />
            </Field>
          </FieldFrame>
        )
      }}
    </DemoVariants>
  )
}
