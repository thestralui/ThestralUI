import type { ReactNode } from 'react'
import { Popover, SizableText, XStack, YStack } from 'thestralui'

type HoverMode = true | { delay?: number; restMs?: number }
function PointerPopup({
  id,
  hover,
  offset = 8,
  exit = false,
  trigger,
  children,
}: {
  id: string
  hover: HoverMode
  offset?: number
  exit?: boolean
  trigger: ReactNode
  children: ReactNode
}) {
  return (
    <Popover placement="bottom" hoverable={hover} offset={offset}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Content
        id={id + '-content'}
        disableFocusScope
        transition={{
          duration: exit ? '500ms' : '200ms',
          properties: 'opacity, transform',
        }}
        opacity={exit ? '1 enter:0 exit:0' : 'enter:0 exit:0'}
        y="enter:-4px exit:-4px"
        bg="color-4"
        rounded="4"
        px="4"
        py="3"
      >
        {children}
      </Popover.Content>
    </Popover>
  )
}
const anchor = {
  render: 'button',
  className: 'fixture-control',
  px: '4',
  py: '2',
  bg: 'color-3',
  rounded: '4',
  cursor: 'pointer',
} as const
export function PopoverHoverableDelayCase() {
  return (
    <YStack p="10" items="center" gap="4">
      <SizableText>Pointer entry delay</SizableText>
      <PointerPopup
        id="delay"
        hover={{ delay: 400 }}
        trigger={
          <XStack {...anchor} id="delay-trigger">
            <SizableText>Open after delay</SizableText>
          </XStack>
        }
      >
        <SizableText>Timed entry</SizableText>
      </PointerPopup>
    </YStack>
  )
}
export function PopoverHoverableRestMsCase() {
  return (
    <YStack p="10" items="center" gap="4">
      <SizableText>Motionless pointer</SizableText>
      <PointerPopup
        id="restms"
        hover={{ restMs: 400 }}
        trigger={
          <XStack {...anchor} id="restms-trigger">
            <SizableText>Rest to open</SizableText>
          </XStack>
        }
      >
        <SizableText>Timed rest</SizableText>
      </PointerPopup>
    </YStack>
  )
}
export function PopoverHoverableSafePolygonCase() {
  return (
    <YStack p="10" items="center" gap="4">
      <SizableText>Cross the pointer corridor</SizableText>
      <PointerPopup
        id="safepoly"
        offset={80}
        hover={{ restMs: 260, delay: 0 }}
        trigger={
          <XStack {...anchor} id="safepoly-trigger">
            <SizableText>Open across gap</SizableText>
          </XStack>
        }
      >
        <SizableText id="safepoly-text">Pointer destination</SizableText>
      </PointerPopup>
    </YStack>
  )
}
export function PopoverHoverableExitAnimCase() {
  return (
    <YStack p="10" items="center" gap="4">
      <SizableText>Pointer exit duration</SizableText>
      <XStack id="away-target" position="absolute" bottom="4" left="4">
        <SizableText>Outside target</SizableText>
      </XStack>
      <PointerPopup
        id="exitanim"
        exit
        hover={true}
        trigger={
          <XStack {...anchor} id="exitanim-trigger">
            <SizableText>Inspect exit</SizableText>
          </XStack>
        }
      >
        <SizableText>Fading layer</SizableText>
      </PointerPopup>
    </YStack>
  )
}
