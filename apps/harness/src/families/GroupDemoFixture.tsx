import { Minus, Plus } from 'thestralui/icons'
import { useState } from 'react'
import { GroupFrame as PackageGroupFrame } from '@thestralui/ui/components/layout/group/index'
import { GroupFrame as UiGroupFrame } from 'thestralui/unstyled'
import { GroupFrame as BundleGroupFrame, Button, Text } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', GroupFrame: PackageGroupFrame },
  { label: 'UI', GroupFrame: UiGroupFrame },
  { label: 'Bundle', GroupFrame: BundleGroupFrame },
]

export function GroupDemoFixture() {
  const [seats, setSeats] = useState(1)
  return (
    <DemoVariants title="Party size" variants={variants}>
      {({ GroupFrame }) => (
        <GroupFrame
          role="group"
          aria-label="Seat count"
          flexDirection="row"
          gap="3"
          items="center"
          justify="center"
          bg="color-3"
          p="3"
          borderRadius="4"
        >
          <Button
            disabled={seats === 1}
            onPress={() => setSeats(seats - 1)}
            aria-label="Remove a seat"
          >
            <Minus size={16} />
          </Button>
          <Text>
            {seats} {seats === 1 ? 'seat' : 'seats'}
          </Text>
          <Button onPress={() => setSeats(seats + 1)} aria-label="Add a seat">
            <Plus size={16} />
          </Button>
        </GroupFrame>
      )}
    </DemoVariants>
  )
}
