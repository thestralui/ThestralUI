import {
  Label as PackageLabel,
  LabelFrame as PackageLabelFrame,
} from '@thestralui/ui/components/typography/label/index'
import { Label as UiLabel, LabelFrame as UiLabelFrame } from 'thestralui/unstyled'
import {
  Label as BundleLabel,
  LabelFrame as BundleLabelFrame,
  Input,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', Label: PackageLabel, LabelFrame: PackageLabelFrame },
  { label: 'UI', Label: UiLabel, LabelFrame: UiLabelFrame },
  { label: 'Bundle', Label: BundleLabel, LabelFrame: BundleLabelFrame },
]

export function LabelDemoFixture() {
  return (
    <DemoVariants title="Mailing address" variants={variants}>
      {({ Label, LabelFrame }) => (
        <YStack gap="2">
          <Label htmlFor="recipient">Recipient name</Label>
          <Input id="recipient" aria-label="Recipient name" placeholder="Full name" />
          <LabelFrame htmlFor="destination" fontWeight="600">
            Destination city
          </LabelFrame>
          <Input id="destination" aria-label="Destination city" placeholder="City" />
        </YStack>
      )}
    </DemoVariants>
  )
}
