import {
  getDismissableLayerCount,
  useHasDismissableLayers,
  useIsInsideDismissable,
} from '@thestralui/dismissable'
import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, Input, Popover, Text, Tooltip, XStack, YStack } from 'thestralui'
import { Select } from '../components/Select'

function Choice({
  owner,
  options,
  value,
  choose,
}: {
  owner: string
  options: string[]
  value: string
  choose: (value: string) => void
}) {
  const id = `${owner}-select`
  return (
    <Select value={value} onValueChange={choose}>
      <Select.Trigger testID={`${id}-trigger`} aria-label={`Choose ${owner} option`}>
        <Select.Value placeholder="Choose an option" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        <Select.Viewport testID={`${id}-viewport`}>
          {options.map((option) => (
            <Select.Item testID={`${id}-${option}`} value={option} key={option}>
              <Select.ItemText>{option}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}

function LayerDialog({
  id,
  open,
  change,
  children,
}: {
  id: string
  open: boolean
  change: (open: boolean) => void
  children?: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={change}>
      <Dialog.Trigger asChild>
        <Button testID={`${id}-trigger`}>Open {id}</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay testID={`${id}-overlay`} opacity={0.5} />
        <Dialog.Content bordered elevate testID={`${id}-content`}>
          <YStack gap="3" padding="2">
            <Dialog.Title>{id}</Dialog.Title>
            <Dialog.Description>Dismiss the active layer.</Dialog.Description>
            {children}
            <Dialog.Close asChild>
              <Button testID={`${id}-close`}>Close {id}</Button>
            </Dialog.Close>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

function LayerReadout() {
  const outside = useRef<HTMLDivElement>(null)
  const hasLayers = useHasDismissableLayers()
  const inside = useIsInsideDismissable(outside)
  const [count, update] = useState(getDismissableLayerCount)
  useEffect(() => {
    const timer = setInterval(() => update(getDismissableLayerCount()), 100)
    return () => clearInterval(timer)
  }, [])
  return (
    <YStack testID="hook-tester" ref={outside as any} gap="2">
      <Text testID="has-layers-status">useHasDismissableLayers: {String(hasLayers)}</Text>
      <Text testID="layer-count-status">getDismissableLayerCount: {count}</Text>
      <Text testID="is-inside-status">useIsInsideDismissable: {String(inside)}</Text>
    </YStack>
  )
}

export function DismissLayerStackingCase() {
  const [popover, showPopover] = useState(false)
  const [nested, showNested] = useState(false)
  const [standalone, showStandalone] = useState(false)
  const [fruit, setFruit] = useState('')
  const [color, setColor] = useState('')
  return (
    <YStack gap="4" p="4">
      <XStack gap="4" flexWrap="wrap">
        <Popover open={popover} onOpenChange={showPopover}>
          <Popover.Trigger asChild>
            <Button testID="popover-trigger">Open options</Button>
          </Popover.Trigger>
          <Popover.Content
            testID="popover-content"
            padding="4"
            borderWidth={1}
            borderColor="border-color"
            bg="background"
            boxShadow="0 4px 12px shadow-color"
          >
            <YStack gap="3" width={280}>
              <Input testID="popover-input" aria-label="Popover input" />
              <Choice
                owner="popover"
                options={['apple', 'banana']}
                value={fruit}
                choose={setFruit}
              />
              <LayerDialog id="dialog" open={nested} change={showNested}>
                <Input autoFocus testID="dialog-input" aria-label="Dialog input" />
                <Choice
                  owner="dialog"
                  options={['red', 'blue']}
                  value={color}
                  choose={setColor}
                />
                <Tooltip zIndex={1_000_000}>
                  <Tooltip.Trigger asChild>
                    <Button testID="dialog-tooltip-trigger">Inspect layer</Button>
                  </Tooltip.Trigger>
                  <Tooltip.Content
                    testID="dialog-tooltip-content"
                    y="enter:-4px exit:-4px"
                    opacity="enter:0 exit:0"
                  >
                    <Text>Dialog tooltip</Text>
                  </Tooltip.Content>
                </Tooltip>
              </LayerDialog>
              <Popover.Close asChild>
                <Button testID="popover-close">Close options</Button>
              </Popover.Close>
            </YStack>
          </Popover.Content>
        </Popover>
        <LayerDialog id="dialog2" open={standalone} change={showStandalone} />
      </XStack>
      <Text testID="popover-status">Popover: {popover ? 'open' : 'closed'}</Text>
      <Text testID="dialog-status">Dialog: {nested ? 'open' : 'closed'}</Text>
      <Text testID="dialog2-status">Dialog 2: {standalone ? 'open' : 'closed'}</Text>
      <LayerReadout />
    </YStack>
  )
}
