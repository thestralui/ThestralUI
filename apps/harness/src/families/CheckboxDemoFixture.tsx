import { useContext, useState } from 'react'
import { Check } from 'thestralui/icons'
import {
  Checkbox as PackageCheckbox,
  CheckboxContext as PackageCheckboxContext,
  CheckboxFrame as PackageCheckboxFrame,
  CheckboxIndicatorFrame as PackageCheckboxIndicatorFrame,
  CheckboxStyledContext as PackageCheckboxStyledContext,
} from '@thestralui/ui/components/forms/checkbox/index'
import {
  Checkbox as UiCheckbox,
  CheckboxContext as UiCheckboxContext,
  CheckboxFrame as UiCheckboxFrame,
  CheckboxIndicatorFrame as UiCheckboxIndicatorFrame,
  CheckboxStyledContext as UiCheckboxStyledContext,
} from 'thestralui/unstyled'
import {
  Checkbox as BundleCheckbox,
  CheckboxContext as BundleCheckboxContext,
  CheckboxFrame as BundleCheckboxFrame,
  CheckboxIndicator as BundleCheckboxIndicator,
  CheckboxIndicatorFrame as BundleCheckboxIndicatorFrame,
  CheckboxStyledContext as BundleCheckboxStyledContext,
  Label,
  Text,
  XStack,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Checkbox: PackageCheckbox,
    CheckboxContext: PackageCheckboxContext,
    CheckboxFrame: PackageCheckboxFrame,
    CheckboxIndicator: PackageCheckbox.Indicator,
    CheckboxIndicatorFrame: PackageCheckboxIndicatorFrame,
    CheckboxStyledContext: PackageCheckboxStyledContext,
  },
  {
    label: 'UI',
    Checkbox: UiCheckbox,
    CheckboxContext: UiCheckboxContext,
    CheckboxFrame: UiCheckboxFrame,
    CheckboxIndicator: UiCheckbox.Indicator,
    CheckboxIndicatorFrame: UiCheckboxIndicatorFrame,
    CheckboxStyledContext: UiCheckboxStyledContext,
  },
  {
    label: 'Bundle',
    Checkbox: BundleCheckbox,
    CheckboxContext: BundleCheckboxContext,
    CheckboxFrame: BundleCheckboxFrame,
    CheckboxIndicator: BundleCheckboxIndicator,
    CheckboxIndicatorFrame: BundleCheckboxIndicatorFrame,
    CheckboxStyledContext: BundleCheckboxStyledContext,
  },
]

type Parts = (typeof variants)[number]

function SubscriptionIcon({ CheckboxStyledContext }: Parts) {
  const { disabled } = CheckboxStyledContext.useStyledContext()
  return <Check size={18} opacity={disabled ? 0.5 : 1} />
}

function SubscriptionMark(parts: Parts) {
  const { CheckboxContext, CheckboxIndicator, CheckboxIndicatorFrame } = parts
  const { checked } = useContext(CheckboxContext)
  return (
    <CheckboxIndicator forceMount>
      <CheckboxIndicatorFrame>
        {checked && <SubscriptionIcon {...parts} />}
      </CheckboxIndicatorFrame>
    </CheckboxIndicator>
  )
}

export function CheckboxDemoFixture() {
  const [subscribed, setSubscribed] = useState(true)
  return (
    <DemoVariants title="Email subscriptions" variants={variants}>
      {(parts) => {
        const { Checkbox, CheckboxFrame } = parts
        return (
          <YStack gap="3">
            <XStack gap="2" items="center">
              <Checkbox
                id="event-news"
                aria-label="Event reminders"
                checked={subscribed}
                onCheckedChange={(checked) => setSubscribed(checked === true)}
                width={28}
                height={28}
                borderWidth={1}
                borderColor="color"
                borderRadius="2"
              >
                <SubscriptionMark {...parts} />
              </Checkbox>
              <Label htmlFor="event-news">Event reminders</Label>
            </XStack>
            <XStack gap="2" items="center">
              <CheckboxFrame
                disabled
                {...(parts.label === 'Bundle' && { defaultChecked: true })}
                role="checkbox"
                aria-label="Account alerts"
                aria-checked
                width={28}
                height={28}
                borderWidth={1}
                borderColor="border-color"
                borderRadius="2"
              >
                <SubscriptionIcon {...parts} />
              </CheckboxFrame>
              <Text>Account alerts are required</Text>
            </XStack>
            <Text>{subscribed ? 'Reminders enabled' : 'Reminders paused'}</Text>
          </YStack>
        )
      }}
    </DemoVariants>
  )
}
