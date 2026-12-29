import { useState } from 'react'
import { Check, Plus } from 'thestralui/icons'
import {
  ButtonFrame as PackageButtonFrame,
  ButtonIcon as PackageButtonIcon,
  ButtonText as PackageButtonText,
} from '@thestralui/ui/components/actions/button/index'
import {
  ButtonFrame as UiButtonFrame,
  ButtonIcon as UiButtonIcon,
  ButtonText as UiButtonText,
} from 'thestralui/unstyled'
import {
  ButtonFrame as BundleButtonFrame,
  ButtonIcon as BundleButtonIcon,
  ButtonText as BundleButtonText,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    ButtonFrame: PackageButtonFrame,
    ButtonIcon: PackageButtonIcon,
    ButtonText: PackageButtonText,
  },
  {
    label: 'UI',
    ButtonFrame: UiButtonFrame,
    ButtonIcon: UiButtonIcon,
    ButtonText: UiButtonText,
  },
  {
    label: 'Bundle',
    ButtonFrame: BundleButtonFrame,
    ButtonIcon: BundleButtonIcon,
    ButtonText: BundleButtonText,
  },
]

export function ButtonDemoFixture() {
  const [added, setAdded] = useState(false)
  return (
    <DemoVariants title="Reading list" variants={variants}>
      {({ ButtonFrame, ButtonIcon, ButtonText }) => (
        <ButtonFrame
          aria-pressed={added}
          onPress={() => setAdded(!added)}
          bg="color-3"
          minHeight={48}
          gap="2"
          p="3"
          borderRadius="3"
        >
          <ButtonIcon size={18}>{added ? <Check /> : <Plus />}</ButtonIcon>
          <ButtonText>{added ? 'Saved for later' : 'Save for later'}</ButtonText>
        </ButtonFrame>
      )}
    </DemoVariants>
  )
}
