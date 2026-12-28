import { useMemo, useState } from 'react'
import { AnimatePresence, Paragraph, Popover, styled, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const names = ['Tab A', 'Tab B', 'Tab C', 'Tab D', 'Tab E']
const Slide = styled(YStack, {
  position: 'absolute',
  inset: 0,
  x: 0,
  opacity: 1,
  variants: {
    going: styled.dynamic<number>((direction) => ({
      x: `enter:${direction * 100}px exit:${-direction * 100}px`,
      opacity: 'enter:0 exit:0',
    })),
  } as const,
})

declare global {
  interface Window {
    __popoverCloseCount?: number
  }
}

export function TabHoverAnimationCase() {
  const [open, setOpen] = useState(false)
  const [{ index, going }, select] = useState({ index: -1, going: 0 })
  const [exits, record] = useState({ count: 0, at: 0 })
  const hover = useMemo(() => {
    if (typeof window === 'undefined') return true
    const params = new URLSearchParams(window.location.search)
    const delay = params.get('hoverDelay'),
      rest = params.get('restMs')
    if (delay === null && rest === null) return true
    return {
      delay: delay === null ? undefined : Number(delay),
      restMs: rest === null ? undefined : Number(rest),
    }
  }, [])
  const current = names[index]
  return (
    <YStack padding="4" gap="4">
      <Paragraph id="going-direction" data-going={going}>
        Direction: {going}
      </Paragraph>
      <Popover
        scope="tab-hover-test"
        open={open}
        placement="top"
        offset={8}
        hoverable={hover}
        onOpenChange={(next) => {
          if (open && !next)
            window.__popoverCloseCount = (window.__popoverCloseCount ?? 0) + 1
          setOpen(next)
        }}
      >
        <XStack gap="2">
          {names.map((name, i) => {
            const id = 'tab-tab-' + name.at(-1)?.toLowerCase()
            return (
              <Popover.Trigger
                key={name}
                scope="tab-hover-test"
                asChild="except-style"
                onMouseEnter={() =>
                  select((previous) =>
                    previous.index === i
                      ? previous
                      : {
                          index: i,
                          going: previous.index < 0 ? 0 : Math.sign(i - previous.index),
                        }
                  )
                }
              >
                <Button id={id} testID={id} theme={i === index ? 'blue' : undefined}>
                  {name}
                </Button>
              </Popover.Trigger>
            )
          })}
        </XStack>
        <Popover.Content
          id="hover-content"
          testID="hover-content"
          animatePosition
          disableFocusScope
          y="enter:-4px exit:6px"
          opacity="1 enter:0 exit:0"
          transition={{ duration: '500ms', properties: 'transform, opacity' }}
        >
          <YStack
            width={250}
            height={120}
            bg="color-3"
            overflow="hidden"
            borderRadius="4"
          >
            <AnimatePresence
              initial={false}
              custom={{ going }}
              onExitComplete={() =>
                record((previous) => ({ count: previous.count + 1, at: Date.now() }))
              }
            >
              {open && current && (
                <Slide
                  key={current}
                  going={going}
                  id="slide-content"
                  testID="slide-content"
                  data-tab={current}
                  data-going={going}
                  transition="200ms"
                >
                  <Paragraph testID="tab-content-title">{current}</Paragraph>
                </Slide>
              )}
            </AnimatePresence>
          </YStack>
        </Popover.Content>
      </Popover>
      <Paragraph
        id="exit-count"
        testID="exit-count"
        data-count={exits.count}
        data-last-time={exits.at}
      >
        Exits: {exits.count}
      </Paragraph>
    </YStack>
  )
}
