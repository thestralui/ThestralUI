import { useState } from 'react'
import { AnimatePresence, Popover, SizableText, XStack, YStack, styled } from 'thestralui'

const targets = ['about', 'blog', 'contact']
const caption = (id: string) => id.charAt(0).toUpperCase() + id.slice(1)
const Panel = styled(YStack, {
  position: 'absolute',
  inset: 0,
  p: '4',
  x: 0,
  opacity: 1,
  variants: {
    going: styled.dynamic<number>((direction) => ({
      x: `enter:${direction > 0 ? 80 : -80}px exit:${direction < 0 ? 80 : -80}px`,
      opacity: 'enter:0 exit:0',
    })),
  } as const,
})
export function PopoverHoverableScopedCase() {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState({ index: -1, going: 0 })
  const active = targets[panel.index]
  function hover(index: number) {
    setPanel((previous) =>
      previous.index === index
        ? previous
        : { index, going: previous.index === -1 ? 0 : index > previous.index ? 1 : -1 }
    )
  }
  return (
    <YStack p="4" gap="4">
      <SizableText>Scoped pointer targets</SizableText>
      <YStack height={60} />
      <Popover
        scope="nav"
        placement="bottom"
        offset={8}
        open={open}
        onOpenChange={setOpen}
        hoverable={{ delay: 300, restMs: 300 }}
      >
        <XStack gap="2" id="nav-triggers">
          {targets.map((id, index) => (
            <Popover.Trigger
              key={id}
              scope="nav"
              display="contents"
              asChild="except-style"
              onMouseEnter={() => hover(index)}
            >
              <XStack
                id={'nav-trigger-' + id}
                className="fixture-control"
                render="button"
                px="4"
                py="2"
                bg={`${open && active === id ? 'color-4' : 'color-3'} hover:color-4`}
                rounded="4"
                cursor="pointer"
              >
                <SizableText>{caption(id)}</SizableText>
              </XStack>
            </Popover.Trigger>
          ))}
        </XStack>
        <Popover.Content
          id="nav-content"
          scope="nav"
          animatePosition
          disableFocusScope
          transition={{ duration: '500ms', properties: 'transform, opacity' }}
          opacity="1 enter:0 exit:0"
          y="enter:-6px exit:4px"
          width={300}
          height={200}
        >
          <YStack
            width={300}
            height={200}
            bg="color-2"
            rounded="5"
            position="relative"
            overflow="hidden"
            outlineColor="color-4"
            outlineStyle="solid"
            outlineWidth={1}
          >
            <AnimatePresence initial={false} custom={{ going: panel.going }}>
              {active && (
                <Panel key={active} going={panel.going}>
                  <SizableText id={'nav-panel-' + active} size="5">
                    {caption(active)} Panel
                  </SizableText>
                  <SizableText size="3">Selected target {active}</SizableText>
                </Panel>
              )}
            </AnimatePresence>
          </YStack>
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
