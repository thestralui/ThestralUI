import { Portal, PortalHost, PortalItem, PortalProvider } from 'thestralui/unstyled'
import {
  Portal as UiPortal,
  PortalHost as UiPortalHost,
  PortalItem as UiPortalItem,
  PortalProvider as UiPortalProvider,
} from 'thestralui/unstyled'
import {
  Portal as BundlePortal,
  PortalHost as BundlePortalHost,
  PortalItem as BundlePortalItem,
  PortalProvider as BundlePortalProvider,
} from 'thestralui'
import { useId, useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: Portal,
    Host: PortalHost,
    Item: PortalItem,
    Provider: PortalProvider,
  },
  {
    label: 'UI',
    Root: UiPortal,
    Host: UiPortalHost,
    Item: UiPortalItem,
    Provider: UiPortalProvider,
  },
  {
    label: 'Bundle',
    Root: BundlePortal,
    Host: BundlePortalHost,
    Item: BundlePortalItem,
    Provider: BundlePortalProvider,
  },
]

type Parts = (typeof variants)[number]

export function PortalDemoFixture() {
  return (
    <DemoVariants title="Preview a pinned notice" variants={variants}>
      {(parts) => <PinnedNotice {...parts} />}
    </DemoVariants>
  )
}

function PinnedNotice({ Root, Host, Item, Provider }: Parts) {
  const [pinned, setPinned] = useState(false)
  const banner = useId()
  return (
    <Provider rootHostName={banner + '-overlay'}>
      <YStack gap="3">
        <Text>Notice board</Text>
        <Host name={banner} />
        <Button onPress={() => setPinned(!pinned)}>
          {pinned ? 'Unpin notice' : 'Pin notice'}
        </Button>
        <Item hostName={banner}>
          <Text>{pinned ? 'Pinned to screen' : 'Draft notice'}</Text>
        </Item>
        {pinned && (
          <Root open onRequestClose={() => setPinned(false)}>
            <YStack
              position="absolute"
              bottom="6"
              alignSelf="center"
              gap="2"
              p="3"
              backgroundColor="background"
              borderRadius="3"
            >
              <Text>The reading room closes at six.</Text>
              <Button onPress={() => setPinned(false)}>Dismiss notice</Button>
            </YStack>
          </Root>
        )}
      </YStack>
    </Provider>
  )
}
