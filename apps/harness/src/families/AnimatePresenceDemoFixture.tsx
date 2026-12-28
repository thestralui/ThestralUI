import { AnimatePresence, PresenceChild } from '@thestralui/animate-presence'
import { AnimatePresence as UIList, PresenceChild as UIChild } from '@thestralui/ui'
import { useState } from 'react'
import {
  AnimatePresence as BundleList,
  PresenceChild as BundleChild,
  Button,
  Text,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function AnimatePresenceDemoFixture() {
  const [saved, setSaved] = useState(false)
  return (
    <DemoVariants
      title="Reading list"
      variants={[
        { label: 'Package', List: AnimatePresence, Child: PresenceChild },
        { label: 'UI', List: UIList, Child: UIChild },
        { label: 'Bundle', List: BundleList, Child: BundleChild },
      ]}
    >
      {({ List, Child }) => (
        <>
          <Button onPress={() => setSaved(!saved)}>
            {saved ? 'Remove article' : 'Save article'}
          </Button>
          <List initial={false} mode="wait">
            <YStack
              key={saved ? 'article' : 'empty'}
              transition="quick"
              opacity="1 enter:0 exit:0"
            >
              <Text>{saved ? 'Walking the coast' : 'No saved articles'}</Text>
            </YStack>
          </List>
          <Child isPresent={saved} initial={false}>
            <Text transition="quick" opacity="1 exit:0" aria-hidden={!saved}>
              Available offline
            </Text>
          </Child>
        </>
      )}
    </DemoVariants>
  )
}
