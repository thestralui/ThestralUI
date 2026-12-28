import { memo } from 'react'
import {
  Menu,
  Paragraph,
  Popover,
  SizableText,
  Text,
  View,
  XStack,
  YStack,
} from 'thestralui'
import { Button } from '../components/Button'
import { useRenderCount } from '../components/useRenderCount'

const anchors = [1, 2, 3]
const popScope = 'multi-anchor-popover'
const PopAnchor = memo(function PopAnchor({ index }: { index: number }) {
  const id = 'pop-trigger-' + index
  const readout = id + '-render-count'
  const count = useRenderCount()
  return (
    <View>
      <Popover.Trigger asChild scope={popScope}>
        <Button testID={id}>Open layer {index}</Button>
      </Popover.Trigger>
      <Text id={readout} testID={readout}>
        renders: {count}
      </Text>
    </View>
  )
})
const MenuAnchor = memo(function MenuAnchor({ index }: { index: number }) {
  const id = 'menu-trigger-' + index
  const readout = id + '-render-count'
  const count = useRenderCount()
  return (
    <View>
      <Menu.Trigger asChild>
        <Button testID={id}>Open menu {index}</Button>
      </Menu.Trigger>
      <Text id={readout} testID={readout}>
        renders: {count}
      </Text>
    </View>
  )
})
export function PopoverAndMenuMultiTriggerCase() {
  return (
    <YStack flex={1} p="4" gap="8" bg="background">
      <YStack gap="2">
        <SizableText testID="popover-section-label">Popover anchor counts</SizableText>
        <Popover scope={popScope} placement="bottom-start" offset={4}>
          <XStack gap="4">
            {anchors.map((index) => (
              <PopAnchor key={index} index={index} />
            ))}
          </XStack>
          <Popover.Content
            scope={popScope}
            testID="pop-content"
            p="3"
            minWidth={160}
            opacity="enter:0 exit:0"
            y="enter:-8px exit:-8px"
          >
            <Popover.Arrow scope={popScope} />
            <Paragraph testID="pop-content-text">Shared popover</Paragraph>
            <Popover.Close scope={popScope} asChild>
              <Button testID="pop-close" size="sm">
                Dismiss layer
              </Button>
            </Popover.Close>
          </Popover.Content>
        </Popover>
      </YStack>
      <YStack gap="2">
        <SizableText testID="menu-section-label">Menu anchor counts</SizableText>
        <Menu placement="bottom-start" offset={4}>
          <XStack gap="4">
            {anchors.map((index) => (
              <MenuAnchor key={index} index={index} />
            ))}
          </XStack>
          <Menu.Portal>
            <Menu.Content
              data-testid="menu-content"
              p="2"
              minWidth={160}
              borderWidth={1}
              borderColor="border-color"
              boxShadow="0 4px 12px shadow-color"
            >
              {['Alpha', 'Beta'].map((title, i) => (
                <Menu.Item
                  key={title}
                  data-testid={'menu-item-' + (i === 0 ? 'a' : 'b')}
                  textValue={title}
                >
                  <Menu.ItemTitle>{title}</Menu.ItemTitle>
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
    </YStack>
  )
}
