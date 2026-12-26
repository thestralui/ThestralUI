import { ArrowDown, ArrowUp } from '@thestralui/local-icons'
import {
  Popper,
  PopperAnchor,
  PopperContent,
  PopperContentFrame,
  PopperArrow,
  PopperArrowFrame,
  PopperContextFast,
  PopperContextSlow,
  PopperProvider,
  PopperProviderFast,
  PopperProviderSlow,
} from '@thestralui/popper'
import {
  Popper as UiPopper,
  PopperAnchor as UiPopperAnchor,
  PopperContent as UiPopperContent,
  PopperContentFrame as UiPopperContentFrame,
  PopperArrow as UiPopperArrow,
  PopperArrowFrame as UiPopperArrowFrame,
  PopperContextFast as UiPopperContextFast,
  PopperContextSlow as UiPopperContextSlow,
  PopperProvider as UiPopperProvider,
  PopperProviderFast as UiPopperProviderFast,
  PopperProviderSlow as UiPopperProviderSlow,
} from '@thestralui/ui'
import {
  Popper as BundlePopper,
  PopperAnchor as BundlePopperAnchor,
  PopperContent as BundlePopperContent,
  PopperContentFrame as BundlePopperContentFrame,
  PopperArrow as BundlePopperArrow,
  PopperArrowFrame as BundlePopperArrowFrame,
  PopperContextFast as BundlePopperContextFast,
  PopperContextSlow as BundlePopperContextSlow,
  PopperProvider as BundlePopperProvider,
  PopperProviderFast as BundlePopperProviderFast,
  PopperProviderSlow as BundlePopperProviderSlow,
} from 'thestralui'
import { useState } from 'react'
import { Button, Input, Portal, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: Popper,
    Anchor: PopperAnchor,
    Content: PopperContent,
    ContentFrame: PopperContentFrame,
    Arrow: PopperArrow,
    ArrowFrame: PopperArrowFrame,
    Fast: PopperContextFast,
    Slow: PopperContextSlow,
    Provider: PopperProvider,
    FastProvider: PopperProviderFast,
    SlowProvider: PopperProviderSlow,
  },
  {
    label: 'UI',
    Root: UiPopper,
    Anchor: UiPopperAnchor,
    Content: UiPopperContent,
    ContentFrame: UiPopperContentFrame,
    Arrow: UiPopperArrow,
    ArrowFrame: UiPopperArrowFrame,
    Fast: UiPopperContextFast,
    Slow: UiPopperContextSlow,
    Provider: UiPopperProvider,
    FastProvider: UiPopperProviderFast,
    SlowProvider: UiPopperProviderSlow,
  },
  {
    label: 'Bundle',
    Root: BundlePopper,
    Anchor: BundlePopperAnchor,
    Content: BundlePopperContent,
    ContentFrame: BundlePopperContentFrame,
    Arrow: BundlePopperArrow,
    ArrowFrame: BundlePopperArrowFrame,
    Fast: BundlePopperContextFast,
    Slow: BundlePopperContextSlow,
    Provider: BundlePopperProvider,
    FastProvider: BundlePopperProviderFast,
    SlowProvider: BundlePopperProviderSlow,
  },
]

type Parts = (typeof variants)[number]

export function PopperDemoFixture() {
  return (
    <DemoVariants title="Position a hint beside a field" variants={variants}>
      {(parts) => <NameHint {...parts} />}
    </DemoVariants>
  )
}

function NameHint(parts: Parts) {
  const { Root, Anchor: PositionAnchor } = parts
  const [open, setOpen] = useState(false)
  return (
    <YStack gap="3">
      <Button onPress={() => setOpen(!open)}>{open ? 'Hide hint' : 'Show hint'}</Button>
      <Root open={open} placement="bottom" offset={8}>
        <PositionAnchor>
          <Input aria-label="Account name" placeholder="Account name" />
        </PositionAnchor>
        {open && <FloatingHint {...parts} />}
      </Root>
    </YStack>
  )
}

function FloatingHint({
  Fast,
  Slow,
  Provider,
  FastProvider,
  SlowProvider,
  Content,
  ContentFrame,
  Arrow,
  ArrowFrame,
}: Parts) {
  const position = Fast.useStyledContext()
  const anchor = Slow.useStyledContext()
  return (
    <Portal>
      <Provider scope="hint" {...position}>
        <Content
          scope="hint"
          pointerEvents="auto"
          backgroundColor="background"
          borderRadius="3"
        >
          <Arrow scope="hint" size={10} backgroundColor="background" />
          <ContentFrame
            p="3"
            gap="2"
            borderWidth={1}
            borderColor="border-color"
            borderRadius="3"
          >
            <Text>Choose a unique name.</Text>
            <SlowProvider scope="refresh" {...anchor}>
              <FastProvider scope="refresh" {...position}>
                <Placement Fast={Fast} Slow={Slow} ArrowFrame={ArrowFrame} />
              </FastProvider>
            </SlowProvider>
          </ContentFrame>
        </Content>
      </Provider>
    </Portal>
  )
}

function Placement({
  Fast,
  Slow,
  ArrowFrame,
}: Pick<Parts, 'Fast' | 'Slow' | 'ArrowFrame'>) {
  const { placement } = Fast.useStyledContext('refresh')
  const { update } = Slow.useStyledContext('refresh')
  const above = placement?.startsWith('top')
  const Direction = above ? ArrowDown : ArrowUp
  return (
    <YStack gap="2">
      <ArrowFrame alignItems="center">
        <Direction size={16} />
        <Text>{above ? 'Field below' : 'Field above'}</Text>
      </ArrowFrame>
      <Button onPress={() => update()}>Reposition</Button>
    </YStack>
  )
}
