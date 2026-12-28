import { PresenceContext, ResetPresence } from '@thestralui/animate-presence'
import {
  ClientOnly,
  ClientOnlyContext,
  ComponentContext,
  Configuration,
  GroupContext,
  ThestralUIProvider,
  ThestralUIRoot,
} from '@thestralui/core'
import {
  ClientOnly as UIClient,
  ComponentContext as UIComponent,
  Configuration as UIConfiguration,
  GroupContext as UIGroup,
  PresenceContext as UIPresence,
  ResetPresence as UIReset,
} from '@thestralui/ui'
import { useContext, useState } from 'react'
import {
  Button,
  ClientOnly as BundleClient,
  ComponentContext as BundleComponent,
  Configuration as BundleConfiguration,
  GroupContext as BundleGroup,
  PresenceChild,
  PresenceContext as BundlePresence,
  ResetPresence as BundleReset,
  Text,
  YStack,
} from 'thestralui'
import config from '../thestralui.config'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Core',
    Client: ClientOnly,
    Component: ComponentContext,
    Config: Configuration,
    Group: GroupContext,
    Presence: PresenceContext,
    Reset: ResetPresence,
  },
  {
    label: 'UI',
    Client: UIClient,
    Component: UIComponent,
    Config: UIConfiguration,
    Group: UIGroup,
    Presence: UIPresence,
    Reset: UIReset,
  },
  {
    label: 'Bundle',
    Client: BundleClient,
    Component: BundleComponent,
    Config: BundleConfiguration,
    Group: BundleGroup,
    Presence: BundlePresence,
    Reset: BundleReset,
  },
]

export function ProviderDemoFixture() {
  return (
    <DemoVariants title="Inspect a local preview" variants={variants}>
      {(parts) => <Preview {...parts} />}
    </DemoVariants>
  )
}

type Parts = (typeof variants)[number]

function Preview(parts: Parts) {
  const [isolated, isolate] = useState(true)
  const { Client, Config, Reset } = parts
  return (
    <ThestralUIProvider
      config={config}
      isSubtreeRoot
      defaultTheme="light"
      disableInjectCSS
    >
      <ThestralUIRoot theme="light">
        <Config disableSSR>
          <Client enabled>
            <YStack bg="background" p="3" gap="2" group="preview">
              <PresenceChild isPresent>
                <Reset disabled={!isolated}>
                  <PreviewSettings {...parts} />
                </Reset>
              </PresenceChild>
              <Button onPress={() => isolate(!isolated)}>
                {isolated ? 'Inherit transitions' : 'Isolate transitions'}
              </Button>
            </YStack>
          </Client>
        </Config>
      </ThestralUIRoot>
    </ThestralUIProvider>
  )
}

function PreviewSettings({ Component, Group, Presence }: Parts) {
  const client = useContext(ClientOnlyContext)
  const settings = useContext(Component)
  const groups = useContext(Group)
  const presence = useContext(Presence)
  return (
    <YStack gap="2">
      <Text>{client && settings.disableSSR ? 'Client preview' : 'Server preview'}</Text>
      <Text>Active groups · {Object.keys(groups ?? {}).join(', ') || 'none'}</Text>
      <Text>{presence ? 'Parent transitions' : 'Independent transitions'}</Text>
    </YStack>
  )
}
