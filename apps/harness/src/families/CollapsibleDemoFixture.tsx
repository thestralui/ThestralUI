import {
  Collapsible as PackageCollapsible,
  CollapsibleContent as PackageCollapsibleContent,
  CollapsibleContentFrame as PackageCollapsibleContentFrame,
  CollapsibleTrigger as PackageCollapsibleTrigger,
  CollapsibleTriggerFrame as PackageCollapsibleTriggerFrame,
} from '@thestralui/ui/components/data-display/collapsible/index'
import {
  Collapsible as UiCollapsible,
  CollapsibleContent as UiCollapsibleContent,
  CollapsibleContentFrame as UiCollapsibleContentFrame,
  CollapsibleTrigger as UiCollapsibleTrigger,
  CollapsibleTriggerFrame as UiCollapsibleTriggerFrame,
} from 'thestralui/unstyled'
import {
  Collapsible as BundleCollapsible,
  CollapsibleContent as BundleCollapsibleContent,
  CollapsibleContentFrame as BundleCollapsibleContentFrame,
  CollapsibleTrigger as BundleCollapsibleTrigger,
  CollapsibleTriggerFrame as BundleCollapsibleTriggerFrame,
  Text,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Collapsible: PackageCollapsible,
    CollapsibleContent: PackageCollapsibleContent,
    CollapsibleContentFrame: PackageCollapsibleContentFrame,
    CollapsibleTrigger: PackageCollapsibleTrigger,
    CollapsibleTriggerFrame: PackageCollapsibleTriggerFrame,
  },
  {
    label: 'UI',
    Collapsible: UiCollapsible,
    CollapsibleContent: UiCollapsibleContent,
    CollapsibleContentFrame: UiCollapsibleContentFrame,
    CollapsibleTrigger: UiCollapsibleTrigger,
    CollapsibleTriggerFrame: UiCollapsibleTriggerFrame,
  },
  {
    label: 'Bundle',
    Collapsible: BundleCollapsible,
    CollapsibleContent: BundleCollapsibleContent,
    CollapsibleContentFrame: BundleCollapsibleContentFrame,
    CollapsibleTrigger: BundleCollapsibleTrigger,
    CollapsibleTriggerFrame: BundleCollapsibleTriggerFrame,
  },
]

export function CollapsibleDemoFixture() {
  return (
    <DemoVariants title="Delivery details" variants={variants}>
      {({
        Collapsible,
        CollapsibleContent,
        CollapsibleContentFrame,
        CollapsibleTrigger,
        CollapsibleTriggerFrame,
      }) => (
        <Collapsible defaultOpen>
          <CollapsibleTrigger asChild>
            {({ open }) => (
              <CollapsibleTriggerFrame p="3" bg="color-3">
                <Text>
                  {open ? 'Hide delivery instructions' : 'Show delivery instructions'}
                </Text>
              </CollapsibleTriggerFrame>
            )}
          </CollapsibleTrigger>
          <CollapsibleContent asChild>
            <CollapsibleContentFrame gap="1" p="3">
              <Text>Leave the parcel at reception.</Text>
              <Text>Call on arrival after 6 pm.</Text>
            </CollapsibleContentFrame>
          </CollapsibleContent>
        </Collapsible>
      )}
    </DemoVariants>
  )
}
