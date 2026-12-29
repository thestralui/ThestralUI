import {
  Adapt,
  AdaptParent,
  AdaptCapabilities,
  AdaptContents,
  AdaptPortalContents,
  AdaptContext,
  ProvideAdaptContext,
} from '@thestralui/ui/components/overlays/adapt/index'
import {
  Adapt as UiAdapt,
  AdaptParent as UiAdaptParent,
  AdaptCapabilities as UiAdaptCapabilities,
  AdaptContents as UiAdaptContents,
  AdaptPortalContents as UiAdaptPortalContents,
  AdaptContext as UiAdaptContext,
  ProvideAdaptContext as UiProvideAdaptContext,
} from 'thestralui/unstyled'
import {
  Adapt as BundleAdapt,
  AdaptParent as BundleAdaptParent,
  AdaptCapabilities as BundleAdaptCapabilities,
  AdaptContents as BundleAdaptContents,
  AdaptPortalContents as BundleAdaptPortalContents,
  AdaptContext as BundleAdaptContext,
  ProvideAdaptContext as BundleProvideAdaptContext,
} from 'thestralui'
import { useState } from 'react'
import {
  Button,
  ScrollView,
  Text,
  YStack,
  useAdaptContext,
  useAdaptedCapabilities,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: Adapt,
    Parent: AdaptParent,
    Capabilities: AdaptCapabilities,
    Contents: AdaptContents,
    PortalContents: AdaptPortalContents,
    Context: AdaptContext,
    Provide: ProvideAdaptContext,
  },
  {
    label: 'UI',
    Root: UiAdapt,
    Parent: UiAdaptParent,
    Capabilities: UiAdaptCapabilities,
    Contents: UiAdaptContents,
    PortalContents: UiAdaptPortalContents,
    Context: UiAdaptContext,
    Provide: UiProvideAdaptContext,
  },
  {
    label: 'Bundle',
    Root: BundleAdapt,
    Parent: BundleAdaptParent,
    Capabilities: BundleAdaptCapabilities,
    Contents: BundleAdaptContents,
    PortalContents: BundleAdaptPortalContents,
    Context: BundleAdaptContext,
    Provide: BundleProvideAdaptContext,
  },
]

type Parts = (typeof variants)[number]

export function AdaptDemoFixture() {
  return (
    <DemoVariants title="Move actions between layouts" variants={variants}>
      {(parts) => <ResponsiveActions {...parts} />}
    </DemoVariants>
  )
}

const scope = 'reading-list'

function ResponsiveActions(parts: Parts) {
  const { Root, Parent, Capabilities, Contents } = parts
  const [compact, setCompact] = useState(false)
  const [saved, setSaved] = useState(false)
  return (
    <YStack gap="3">
      <Button onPress={() => setCompact(!compact)}>
        {compact ? 'Use inline actions' : 'Use compact toolbar'}
      </Button>
      <Parent key={compact ? 'toolbar' : 'inline'} scope={scope}>
        <ReadingList {...parts} saved={saved} toggle={() => setSaved(!saved)} />
        <Root when={compact}>
          <Capabilities scroll>
            <Toolbar Contents={Contents} />
          </Capabilities>
        </Root>
      </Parent>
    </YStack>
  )
}

function Toolbar({ Contents }: Pick<Parts, 'Contents'>) {
  const { scroll } = useAdaptedCapabilities()
  return (
    <ScrollView horizontal scrollEnabled={scroll}>
      <Contents scope={scope} />
    </ScrollView>
  )
}

function ReadingList({
  Context,
  Provide,
  PortalContents,
  saved,
  toggle,
}: Parts & SaveProps) {
  const layout = Context.useStyledContext(scope)
  return (
    <YStack gap="2">
      <Text>Coastal walks</Text>
      <PortalContents scope={scope}>
        <Provide {...layout}>
          <SaveAction saved={saved} toggle={toggle} />
        </Provide>
      </PortalContents>
    </YStack>
  )
}

type SaveProps = { saved: boolean; toggle: () => void }

function SaveAction({ saved, toggle }: SaveProps) {
  const { active } = useAdaptContext(scope)
  return (
    <YStack gap="2">
      <Text>{active ? 'Toolbar actions' : 'Inline actions'}</Text>
      <Button size={active ? 'sm' : 'md'} onPress={toggle}>
        {saved ? 'Remove from reading list' : 'Save to reading list'}
      </Button>
    </YStack>
  )
}
