import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from '@thestralui/local-icons'
import { useState } from 'react'
import {
  Adapt,
  Button,
  H1,
  Paragraph,
  Popover,
  Sheet,
  XStack,
  YStack,
  isWeb,
} from 'thestralui'

const arrows = {
  left: ChevronLeft,
  bottom: ChevronDown,
  top: ChevronUp,
  right: ChevronRight,
}

export function PopoverCase() {
  const [adapt, setAdapt] = useState(false)
  return (
    <YStack p="4" gap="4" items="center">
      <H1>Popover placements</H1>
      <XStack gap="2">
        {(Object.keys(arrows) as (keyof typeof arrows)[]).map((placement) => {
          const id = 'popover-' + placement
          return (
            <Popover
              key={placement}
              placement={placement}
              allowFlip
              stayInFrame
              resize
              offset={15}
            >
              <Popover.Trigger asChild>
                <Button
                  id={id + '-trigger'}
                  icon={arrows[placement]}
                  aria-label={'Open ' + placement + ' popover'}
                />
              </Popover.Trigger>
              {adapt && (
                <Adapt when="max-md" platform="touch">
                  <Sheet modal dismissOnSnapToBottom>
                    <Sheet.Overlay />
                    <Sheet.Container>
                      <Sheet.Background />
                      <Adapt.Contents />
                    </Sheet.Container>
                  </Sheet>
                </Adapt>
              )}
              <Popover.Content
                id={id + '-content'}
                width={300}
                height={300}
                transition="100ms"
                y="enter:-10px exit:-10px"
                opacity="enter:0 exit:0"
              >
                <Popover.Arrow />
                <Paragraph>{placement} placement</Paragraph>
                <Popover.Close asChild>
                  <Button id={id + '-close'}>Close</Button>
                </Popover.Close>
              </Popover.Content>
            </Popover>
          )
        })}
      </XStack>
      <Popover>
        <Popover.Trigger asChild>
          <Button id="simple-popover-trigger">Simple Popover</Button>
        </Popover.Trigger>
        <Popover.Content id="simple-popover-content">
          <Paragraph>Independent layer</Paragraph>
          <Popover.Close asChild>
            <Button id="simple-popover-close">Close</Button>
          </Popover.Close>
        </Popover.Content>
      </Popover>
      {!isWeb && <Button onPress={() => setAdapt(!adapt)}>Adapt to sheet</Button>}
    </YStack>
  )
}

// test case for animatePosition - verifies position is correct on re-open
export function PopoverAnimatePositionCase() {
  return (
    <YStack padding="4" gap="4" alignItems="center">
      <H1>Popover animatePosition Test</H1>
      <Paragraph>
        Tests that popover with animatePosition shows at correct position on re-open
      </Paragraph>

      <XStack paddingLeft={100}>
        <Popover offset={10}>
          <Popover.Trigger asChild>
            <Button id="animate-position-trigger">Open Popover</Button>
          </Popover.Trigger>
          <Popover.Content
            id="animate-position-content"
            animatePosition
            transition="quick"
            y="enter:5px exit:5px"
            opacity="enter:0 exit:0"
            backgroundColor="background"
            boxShadow="0 4px 12px shadow-color"
            padding="4"
          >
            <Popover.Arrow />
            <YStack gap="2" width={200}>
              <Paragraph>Popover with animatePosition</Paragraph>
              <Popover.Close asChild>
                <Button size="sm" id="animate-position-close">
                  Close
                </Button>
              </Popover.Close>
            </YStack>
          </Popover.Content>
        </Popover>
      </XStack>
    </YStack>
  )
}
