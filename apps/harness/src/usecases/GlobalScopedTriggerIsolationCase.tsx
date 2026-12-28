import { Menu } from '@thestralui/menu'
import { memo, useState } from 'react'
import { Button, Popover, Text, XStack, YStack } from 'thestralui'

const scope = 'global-shared-popover'
const indices = [1, 2, 3] as const
const Trigger = memo(function Trigger({
  index,
  hover,
}: {
  index: number
  hover?: (n: number) => void
}) {
  const [nextRender] = useState(() => {
    let calls = 0
    return () => ++calls
  })
  const renders = nextRender()
  const kind = hover ? 'popover' : 'menu'
  const id = `global-${kind}-trigger-${index}`
  const control = (
    <Button data-testid={id}>
      {kind} {index}
    </Button>
  )
  return (
    <YStack gap={4} items="center">
      {hover ? (
        <Popover.Trigger scope={scope} asChild onMouseEnter={() => hover(index)}>
          {control}
        </Popover.Trigger>
      ) : (
        <Menu.Trigger asChild>{control}</Menu.Trigger>
      )}
      <Text data-testid={`${id}-renders`} fontSize="1">
        Renders {renders}
      </Text>
    </YStack>
  )
})

export function GlobalScopedTriggerIsolationCase() {
  const [active, activate] = useState(1)
  const [menu, showMenu] = useState(false)
  return (
    <YStack gap="8" p="6">
      <YStack gap="2">
        <Text data-testid="global-popover-label">Shared hover targets</Text>
        <Popover
          scope={scope}
          open={active !== 0}
          onOpenChange={(open) => {
            if (!open) activate(0)
          }}
          offset={8}
          placement="bottom-start"
          hoverable={{ restMs: 0, delay: 0 }}
        >
          <XStack gap="4">
            {indices.map((index) => (
              <Trigger key={index} index={index} hover={activate} />
            ))}
          </XStack>
          <Popover.Content
            data-testid="global-popover-content"
            scope={scope}
            disableFocusScope
            minWidth={180}
            p="3"
            opacity="enter:0 exit:0"
            y="enter:-8px exit:-8px"
          >
            <Popover.Arrow scope={scope} />
            <Text>Target {active}</Text>
          </Popover.Content>
        </Popover>
      </YStack>
      <YStack gap="2">
        <Text data-testid="global-menu-label">Shared menu targets</Text>
        <Menu open={menu} onOpenChange={showMenu} offset={8} placement="bottom-start">
          <XStack gap="4">
            {indices.map((index) => (
              <Trigger key={index} index={index} />
            ))}
          </XStack>
          <Menu.Portal>
            <Menu.Content
              data-testid="global-menu-content"
              minWidth={180}
              p="2"
              borderColor="border-color"
              borderWidth={1}
              boxShadow="0 4px 12px shadow-color"
            >
              {['Alpha', 'Beta'].map((value) => (
                <Menu.Item textValue={value} key={value}>
                  <Menu.ItemTitle>{value}</Menu.ItemTitle>
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
    </YStack>
  )
}
