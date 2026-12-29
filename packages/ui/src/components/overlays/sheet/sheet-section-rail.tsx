'use client'

import { isAndroid, isWeb } from '../../../runtime/environment'
import { getTokenValue } from '../../../styling/config'
import { useEvent } from '../../../runtime/event'
import { type Token } from '../../../styling/types/types'
import type { ScrollView } from '../../layout/scroll-view'
import { XStack, YStack } from '../../layout/stack'
import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
  type RefObject,
} from 'react'
import { MATERIAL_TOUCH_TARGET } from './sheet.constants'
import { SectionScrollView } from './sheet-section-viewport'
import { getStableViewportHeight } from './stable-viewport-height'

const scrollProps = {
  keyboardShouldPersistTaps: 'handled',
  scrollEventThrottle: 16,
} as const

// Measuring the viewport changes the last wrapper's height. Preserve the
// editors and rail controls unless their own data, selection or renderer
// changes. Descendants still subscribe to theme and layout independently.
function Panel<T>({
  section,
  render,
}: {
  section: T
  render: (section: T) => ReactNode
}) {
  return render(section)
}
const SectionPanel = memo(Panel) as typeof Panel

function Item<T extends { id: string }>({
  section,
  selected,
  select,
  render,
}: {
  section: T
  selected: boolean
  select: (id: string) => void
  render: (section: T, selected: boolean, select: () => void) => ReactNode
}) {
  return render(section, selected, () => select(section.id))
}
const SectionItem = memo(Item) as typeof Item

// The DOM has no native drag callbacks or Android window-manager reflows.
const nativeAndroid = process.env.THESTRALUI_TARGET !== 'web' && isAndroid
const useSectionScroll = nativeAndroid ? useAndroidSectionScroll : () => undefined

function useAndroidSectionScroll(
  body: RefObject<ScrollView | null>,
  sectionBounds: RefObject<Map<string, { y: number; height: number }>>,
  current: string,
  viewport: { width: number; height: number }
) {
  const bodyLayout = useRef({ width: 0, height: 0, offset: 0, screenHeight: 0 })
  const bodyScroll = useRef({ active: false, manual: false, anchorHeight: 0 })
  // In a width-capped Android dialog, moving accessibility focus can scroll
  // past the heading and into a row. For larger offsets, restore the start
  // only if the previously visible content will still fit. NonNullable<React.ComponentRef<'span'>['ownerDocument']['defaultView']> managers
  // can report that extra height over several frames.
  useLayoutEffect(() => {
    if (!viewport.width || !viewport.height) return
    const previous = bodyLayout.current
    const { offset } = previous
    // A wide dialog can keep its width cap through rotation. Distinguish
    // that reflow from a keyboard covering the same physical display.
    const screenHeight = getStableViewportHeight()
    bodyLayout.current = { ...viewport, offset, screenHeight }
    const reflow =
      previous.width !== viewport.width || previous.screenHeight !== screenHeight
    const scroll = bodyScroll.current
    if (reflow || viewport.height < previous.height) scroll.anchorHeight = viewport.height
    const section = sectionBounds.current.get(current)
    if (
      !previous.width ||
      !section ||
      section.y === offset ||
      scroll.active ||
      scroll.manual
    )
      return
    const grew = viewport.height > previous.height
    const hidden = offset - section.y
    const canReveal =
      grew && hidden > 0 && hidden <= viewport.height - scroll.anchorHeight
    if (
      ((reflow || canReveal) && section.height <= viewport.height) ||
      (Math.abs(hidden) < MATERIAL_TOUCH_TARGET && (reflow || grew))
    ) {
      scroll.anchorHeight = viewport.height
      body.current?.scrollTo({ y: section.y, animated: false })
    }
  }, [body, sectionBounds, current, viewport])

  function startScrolling() {
    bodyScroll.current.active = true
  }

  function stopScrolling() {
    bodyScroll.current.active = false
  }

  function trackOffset(offset: number) {
    const layout = bodyLayout.current
    if (offset !== layout.offset) {
      layout.offset = offset
      const scroll = bodyScroll.current
      scroll.anchorHeight = layout.height
      scroll.manual = scroll.active
    }
  }

  return {
    trackOffset,
    handlers: {
      onScrollBeginDrag: startScrolling,
      onScrollEndDrag: stopScrolling,
      onMomentumScrollBegin: startScrolling,
      onMomentumScrollEnd: stopScrolling,
      onTouchCancel: stopScrolling,
    },
  }
}

/** Two independent scroll regions inside a bounded sheet or dialog.
 * Selection follows the visible section. The final section can reach the leading edge
 * even when its content is shorter than the viewport.
 */
export function SheetSectionRail<T extends { id: string }>({
  sections,
  renderItem,
  renderSection,
  railWidth,
  sectionPaddingVertical,
  sectionTrailingSpace = 0,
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
  /** Space above and below each panel. A panel's trailing space does not keep it selected. */
  sectionPaddingVertical?: number
  /** Non-interactive space inside a rendered panel, after its final option. */
  sectionTrailingSpace?: number
  navigationLabel: string
  contentLabel: string
}) {
  const body = useRef<ScrollView>(null)
  const rail = useRef<ScrollView>(null)
  const rowBounds = useRef(new Map<string, { y: number; height: number }>()).current
  const railLayout = useRef({ height: 0, offset: 0 })
  const sectionBounds = useRef(new Map<string, { y: number; height: number }>())
  const first = sections[0]?.id
  const [selected, setSelected] = useState(first)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const current = sections.some((section) => section.id === selected) ? selected : first
  const inset =
    sectionPaddingVertical && Number.isFinite(sectionPaddingVertical)
      ? Math.max(0, sectionPaddingVertical)
      : 0

  const trailing = Number.isFinite(sectionTrailingSpace)
    ? Math.max(0, sectionTrailingSpace)
    : 0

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

  const scroll = useSectionScroll(body, sectionBounds, current, viewport)

  function follow(offset: number) {
    scroll?.trackOffset(offset)
    let next = first
    // Advance once the previous panel's last option leaves the viewport.
    // Keep the wrapper start for direct jumps so the leading inset stays visible.
    const leadingEdge = offset + Math.max(1, inset + trailing)
    for (const { id } of sections) {
      const start = sectionBounds.current.get(id)?.y
      if (start === undefined) continue
      if (start > leadingEdge) break
      next = id
    }
    setSelected(next)
  }

  const selectSection = useEvent((id: string) => {
    const y = sectionBounds.current.get(id)?.y
    if (y === undefined) return
    body.current?.scrollTo({ y, animated: false })
    setSelected(id)
  })

  return (
    <XStack flex={1} minHeight={0} {...props}>
      <YStack width={railWidth} maxWidth="45%" minHeight={0}>
        <SectionScrollView
          ref={rail}
          // Adjacent Android hit bounds round outwards at fractional display densities.
          {...(nativeAndroid && {
            contentContainerStyle: {
              rowGap: Number(getTokenValue('px' as Token, 'space') ?? 1),
            },
          })}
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
              // Keep a focused control's outline clear of the scrollport
              // and the next item, including at the first and last rows.
              {...(isWeb && { padding: '0.5' })}
              onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout
                rowBounds.set(section.id, { y, height })
                if (section.id === current) revealCurrent()
              }}
            >
              <SectionItem
                section={section}
                selected={current === section.id}
                select={selectSection}
                render={renderItem}
              />
            </YStack>
          ))}
        </SectionScrollView>
      </YStack>
      <SectionScrollView
        ref={body}
        flex={1}
        minWidth={0}
        // A shrink-wrapped web sheet needs room for the requested rail at
        // its 45% cap. The body can still grow or shrink in a sized sheet.
        {...(isWeb && { width: Math.ceil((railWidth * 55) / 45) })}
        aria-label={contentLabel}
        {...scrollProps}
        {...scroll?.handlers}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout
          setViewport({ width, height })
        }}
        onScroll={(event) => follow(event.nativeEvent.contentOffset.y)}
      >
        {sections.map((section, index) => (
          <YStack
            key={section.id}
            paddingVertical={inset || undefined}
            minHeight={index === sections.length - 1 ? viewport.height : undefined}
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout
              sectionBounds.current.set(section.id, { y, height })
            }}
          >
            <SectionPanel section={section} render={renderSection} />
          </YStack>
        ))}
      </SectionScrollView>
    </XStack>
  )
}
