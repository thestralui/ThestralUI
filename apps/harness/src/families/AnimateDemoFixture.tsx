import { Animate } from 'thestralui/unstyled'
import { Animate as UIAnimate } from 'thestralui/unstyled'
import { useState } from 'react'
import { Animate as BundleAnimate, Button, Text } from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function AnimateDemoFixture() {
  const [show, setShow] = useState(true)
  return (
    <DemoVariants
      title="Train information"
      variants={[
        { label: 'Package', Panel: Animate },
        { label: 'UI', Panel: UIAnimate },
        { label: 'Bundle', Panel: BundleAnimate },
      ]}
    >
      {({ Panel }) => (
        <>
          <Button aria-expanded={show} onPress={() => setShow(!show)}>
            {show ? 'Hide platform' : 'Show platform'}
          </Button>
          <Panel type="presence" present={show} lazyMount>
            <Text key="platform" transition="quick" opacity="1 enter:0 exit:0">
              Board at platform 6
            </Text>
          </Panel>
        </>
      )}
    </DemoVariants>
  )
}
