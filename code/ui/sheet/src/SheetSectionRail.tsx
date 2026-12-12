import { isAndroid } from '@thestralui/constants'
import { getTokenValue, useEvent, type Token } from '@thestralui/core'
import { ScrollView } from '@thestralui/scroll-view'
import { XStack, YStack } from '@thestralui/stacks'
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'

const scrollProps = {
  keyboardShouldPersistTaps: 'handled',
  scrollEventThrottle: 16,
} as const

/** Two independent scroll regions inside a bounded sheet or dialog.
 * Selection follows the visible section. The final section can reach the leading edge
 * even when its content is shorter than the viewport.
 */
export function SheetSectionRail<T extends { id: string }>({
  sections,
  renderItem,
  renderSection,
  railWidth,
  navigationLabel,
  contentLabel,
  ...props
}: Omit<ComponentPropsWithRef<typeof XStack>, 'children' | 'rel' | 'download'> & {
  rel?: string
  download?: boolean | string
  sections: readonly T[]
  renderItem: (section: T, selected: boolean, select: () => void) => ReactNode
  renderSection: (section: T) => ReactNode
  railWidth: number
  navigationLabel: string
  contentLabel: string
}) {
  const body = useRef<ScrollView>(null)
  const rail = useRef<ScrollView>(null)
  const rowBounds = useRef(new Map<string, { y: number; height: number }>()).current
  const railLayout = useRef({ height: 0, offset: 0 })
  const starts = useRef(new Map<string, number>()).current
  const first = sections[0]?.id
  const [selected, setSelected] = useState(first)
  const [viewport, setViewport] = useState(0)
  const current = sections.some((section) => section.id === selected) ? selected : first

  const revealCurrent = useEvent(() => {
    const row = current && rowBounds.get(current)
    if (!row || railLayout.current.height <= 0) return
    const start = railLayout.current.offset
    const lastVisibleStart = row.y + row.height - railLayout.current.height
    const y = Math.min(row.y, Math.max(start, lastVisibleStart))
    if (y !== start) {
      railLayout.current.offset = y
      rail.current?.scrollTo({ y, animated: false })
    }
  })
  useLayoutEffect(revealCurrent, [current, revealCurrent])

  function follow(offset: number) {
    let next = first
    for (const { id } of sections) {
      const start = starts.get(id)
      if (start === undefined) continue
      if (start > offset + 1) break
      next = id
    }
    setSelected(next)
  }

  const selectSection = useEvent((id: string) => {
    const y = starts.get(id)
    if (y === undefined) return
    body.current?.scrollTo({ y, animated: false })
    setSelected(id)
  })

  return (
    <XStack flex={1} minHeight={0} {...props}>
      <YStack width={railWidth} maxWidth="45%" minHeight={0}>
        <ScrollView
          ref={rail}
          // Adjacent Android hit bounds round outwards at fractional display densities.
          contentContainerStyle={
            isAndroid
              ? { rowGap: Number(getTokenValue('px' as Token, 'space') ?? 1) }
              : undefined
          }
          aria-label={navigationLabel}
          {...scrollProps}
          onLayout={(event) => {
            railLayout.current.height = event.nativeEvent.layout.height
            revealCurrent()
          }}
          onScroll={(event) => {
            railLayout.current.offset = event.nativeEvent.contentOffset.y
          }}
        >
          {sections.map((section) => (
            <YStack
              key={section.id}
              onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout
                rowBounds.set(section.id, { y, height })
                if (section.id === current) revealCurrent()
              }}
            >
              {renderItem(section, current === section.id, () =>
                selectSection(section.id)
              )}
            </YStack>
          ))}
        </ScrollView>
      </YStack>
      <ScrollView
        ref={body}
        flex={1}
        minWidth={0}
        aria-label={contentLabel}
        {...scrollProps}
        onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
        onScroll={(event) => follow(event.nativeEvent.contentOffset.y)}
      >
        {sections.map((section, index) => (
          <YStack
            key={section.id}
            minHeight={index === sections.length - 1 ? viewport : undefined}
            onLayout={(event) => starts.set(section.id, event.nativeEvent.layout.y)}
          >
            {renderSection(section)}
          </YStack>
        ))}
      </ScrollView>
    </XStack>
  )
}
