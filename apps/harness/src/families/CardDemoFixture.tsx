import { useState } from 'react'
import {
  Card as PackageCard,
  CardBackground as PackageCardBackground,
  CardFrame as PackageCardFrame,
  CardHeader as PackageCardHeader,
  CardFooter as PackageCardFooter,
} from '@thestralui/ui/components/surfaces/card/index'
import {
  Card as UiCard,
  CardBackground as UiCardBackground,
  CardFrame as UiCardFrame,
  CardHeader as UiCardHeader,
  CardFooter as UiCardFooter,
} from 'thestralui/unstyled'
import {
  Card as BundleCard,
  CardBackground as BundleCardBackground,
  CardFrame as BundleCardFrame,
  CardHeader as BundleCardHeader,
  CardFooter as BundleCardFooter,
  Button,
  Text,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Card: PackageCard,
    CardBackground: PackageCardBackground,
    CardFrame: PackageCardFrame,
    CardHeader: PackageCardHeader,
    CardFooter: PackageCardFooter,
  },
  {
    label: 'UI',
    Card: UiCard,
    CardBackground: UiCardBackground,
    CardFrame: UiCardFrame,
    CardHeader: UiCardHeader,
    CardFooter: UiCardFooter,
  },
  {
    label: 'Bundle',
    Card: BundleCard,
    CardBackground: BundleCardBackground,
    CardFrame: BundleCardFrame,
    CardHeader: BundleCardHeader,
    CardFooter: BundleCardFooter,
  },
]

export function CardDemoFixture() {
  const [reserved, setReserved] = useState(false)
  return (
    <DemoVariants title="Workshop booking" variants={variants}>
      {({ Card, CardBackground, CardFrame, CardHeader, CardFooter }) => (
        <Card gap="3" p="4" borderRadius="4">
          <CardBackground bg="color-3" />
          <CardHeader gap="1">
            <Text fontWeight="600">Botanical sketching</Text>
            <Text>Saturday, 10 am</Text>
          </CardHeader>
          <CardFrame bg="background" borderRadius="2" p="3">
            <Text>{reserved ? 'Your seat is reserved.' : 'Three seats available.'}</Text>
          </CardFrame>
          <CardFooter>
            <Button onPress={() => setReserved(!reserved)}>
              {reserved ? 'Cancel booking' : 'Reserve a seat'}
            </Button>
          </CardFooter>
        </Card>
      )}
    </DemoVariants>
  )
}
