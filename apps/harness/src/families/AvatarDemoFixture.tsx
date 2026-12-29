import { useState } from 'react'
import { TEST_IMAGE_WIDE } from '../usecases/testImage'
import {
  AvatarFrame as PackageAvatarFrame,
  AvatarFallbackFrame as PackageAvatarFallbackFrame,
  AvatarImage as PackageAvatarImage,
  AvatarFallback as PackageAvatarFallback,
} from '@thestralui/ui/components/media/avatar/index'
import {
  AvatarFrame as UiAvatarFrame,
  AvatarFallbackFrame as UiAvatarFallbackFrame,
  AvatarImage as UiAvatarImage,
  AvatarFallback as UiAvatarFallback,
} from 'thestralui/unstyled'
import {
  AvatarFrame as BundleAvatarFrame,
  AvatarFallbackFrame as BundleAvatarFallbackFrame,
  AvatarImage as BundleAvatarImage,
  AvatarFallback as BundleAvatarFallback,
  Avatar,
  Button,
  Text,
  XStack,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    AvatarFrame: PackageAvatarFrame,
    AvatarFallbackFrame: PackageAvatarFallbackFrame,
    AvatarImage: PackageAvatarImage,
    AvatarFallback: PackageAvatarFallback,
  },
  {
    label: 'UI',
    AvatarFrame: UiAvatarFrame,
    AvatarFallbackFrame: UiAvatarFallbackFrame,
    AvatarImage: UiAvatarImage,
    AvatarFallback: UiAvatarFallback,
  },
  {
    label: 'Bundle',
    AvatarFrame: BundleAvatarFrame,
    AvatarFallbackFrame: BundleAvatarFallbackFrame,
    AvatarImage: BundleAvatarImage,
    AvatarFallback: BundleAvatarFallback,
  },
]

export function AvatarDemoFixture() {
  const [logo, setLogo] = useState(true)
  return (
    <DemoVariants title="Team directory" variants={variants}>
      {({ AvatarFrame, AvatarFallbackFrame, AvatarImage, AvatarFallback }) => (
        <YStack gap="3">
          <XStack items="center" gap="3">
            <Avatar circular size={56}>
              {logo && <AvatarImage src={TEST_IMAGE_WIDE} alt="Studio colors" />}
              <AvatarFallback items="center" justify="center" bg="color-4">
                <Text>OS</Text>
              </AvatarFallback>
            </Avatar>
            <Text>Open Studio</Text>
          </XStack>
          <XStack items="center" gap="3">
            <AvatarFrame circular size={56}>
              <AvatarFallbackFrame bg="color-3" items="center" justify="center">
                <Text>ML</Text>
              </AvatarFallbackFrame>
            </AvatarFrame>
            <Text>Maya Lin</Text>
          </XStack>
          <Button onPress={() => setLogo(!logo)}>
            {logo ? 'Show initials' : 'Show logo'}
          </Button>
        </YStack>
      )}
    </DemoVariants>
  )
}
