import { useState } from 'react'
import { Popover, SizableText, XStack, YStack } from 'thestralui'

const targets = [...'abcdef']
export function PopoverHoverableRapidCase() {
  const [open, setOpen] = useState(false)
  const [target, choose] = useState('')
  const label = target.toUpperCase()
  return (
    <YStack p="4" gap="4">
      <SizableText>Rapid pointer transitions</SizableText>
      <YStack height={60} />
      <Popover
        scope="rapid"
        placement="bottom"
        offset={8}
        open={open}
        onOpenChange={setOpen}
        hoverable={{ restMs: 60, delay: 0 }}
      >
        <XStack gap="6" id="rapid-triggers">
          {targets.map((id) => (
            <Popover.Trigger
              key={id}
              scope="rapid"
              display="contents"
              asChild="except-style"
              onMouseEnter={() => choose(id)}
            >
              <XStack
                className="fixture-control"
                render="button"
                id={'rapid-trigger-' + id}
                px="4"
                py="2"
                bg={`${open && target === id ? 'color-5' : 'color-3'} hover:color-4`}
                rounded="4"
                cursor="pointer"
              >
                <SizableText>{id.toUpperCase()}</SizableText>
              </XStack>
            </Popover.Trigger>
          ))}
        </XStack>
        <Popover.Content
          id="rapid-content"
          scope="rapid"
          disableFocusScope
          width={200}
          height={80}
          transition={{ duration: '100ms', properties: 'transform, opacity' }}
          opacity="1 enter:0 exit:0"
          y="enter:-4px exit:4px"
        >
          <YStack
            width={200}
            height={80}
            items="center"
            justify="center"
            bg="color-2"
            rounded="5"
            overflow="hidden"
            position="relative"
          >
            {target && (
              <SizableText id="rapid-panel-label" size="5">
                Panel {label}
              </SizableText>
            )}
          </YStack>
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
