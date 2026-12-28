import { Minus, Plus } from '@thestralui/local-icons'
import { TooltipSimple } from '@thestralui/tooltip'
import { TooltipSimple as UITip } from '@thestralui/ui'
import { useState } from 'react'
import {
  Button,
  Text,
  TooltipGroup,
  TooltipSimple as BundleTip,
  XStack,
  YStack,
} from 'thestralui'

export function TooltipDemoFixture() {
  const [zoom, setZoom] = useState(100)
  return (
    <YStack p="4" gap="3">
      <Text>Map scale · {zoom}%</Text>
      <TooltipGroup>
        <XStack gap="2">
          <TooltipSimple label="Zoom out">
            <Button
              aria-label="Zoom out"
              onPress={() => setZoom(Math.max(25, zoom - 25))}
            >
              <Minus size={16} />
            </Button>
          </TooltipSimple>
          <UITip label="Reset to 100%">
            <Button onPress={() => setZoom(100)}>Reset</Button>
          </UITip>
          <BundleTip label="Zoom in">
            <Button aria-label="Zoom in" onPress={() => setZoom(zoom + 25)}>
              <Plus size={16} />
            </Button>
          </BundleTip>
        </XStack>
      </TooltipGroup>
    </YStack>
  )
}
