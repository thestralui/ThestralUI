import {
  createStyledHOC,
  registerLayoutNode,
  styled,
  type ThestralUIElement,
  View,
} from '@thestralui/core'
import {
  getOverflowAncestors,
  useFloatingRaw as useFloating,
  type ReferenceType,
} from '@thestralui/floating'
import { useComposedRefs } from '@thestralui/compose-refs'
import { composeEventHandlers } from '@thestralui/helpers'
import * as React from 'react'

import { useSelectContext } from './context'
import type { SelectScrollButtonProps, SelectScrollButtonExtraProps } from './types'

export const SelectScrollButtonFrame = styled(View, {
  displayName: 'SelectScrollButton',
})

// The list moves as one surface. Share its position samples across the arrows
// and keep scroll and viewport changes synchronous with floating placement.
function observeScrollButton(
  reference: ReferenceType,
  button: HTMLElement,
  update: () => void
) {
  const owner = reference as HTMLElement
  const release = registerLayoutNode(owner, update)
  const size =
    typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
  size?.observe(button)
  size?.observe(owner)
  const events = new AbortController()
  for (const ancestor of new Set([
    ...getOverflowAncestors(owner),
    ...getOverflowAncestors(button),
  ])) {
    ancestor.addEventListener('scroll', update, { passive: true, signal: events.signal })
    ancestor.addEventListener('resize', update, { signal: events.signal })
  }
  update()
  return () => {
    release()
    size?.disconnect()
    events.abort()
  }
}

function createScrollButton(dir: 'up' | 'down', displayName: string) {
  const scrollUp = dir === 'up'
  const Button = createStyledHOC(
    SelectScrollButtonFrame,
    (propsIn: SelectScrollButtonExtraProps, forwardedRef) => {
      const {
        scope,
        className,
        onPointerEnter,
        onPointerLeave,
        ...frameProps
      }: SelectScrollButtonProps = propsIn
      const context = useSelectContext(scope)
      const floatingRef = context.floatingContext?.refs.floating

      const isVisible = scrollUp ? context.canScrollUp : context.canScrollDown
      const frameRef = React.useRef<any>(null)
      const arrowRef = scrollUp ? context.upArrowRef : context.downArrowRef

      const { x, y, refs, strategy } = useFloating({
        open: context.open && isVisible,
        strategy: 'fixed',
        elements: {
          reference: floatingRef?.current,
        },
        placement: scrollUp ? 'top' : 'bottom',
        whileElementsMounted: observeScrollButton,
      })

      const composedRef = useComposedRefs<HTMLElement | ThestralUIElement | null>(
        forwardedRef,
        refs.setFloating,
        arrowRef
      )

      const stopScroll = () => cancelAnimationFrame(frameRef.current)
      React.useEffect(() => stopScroll, [isVisible])

      return (
        <SelectScrollButtonFrame
          ref={composedRef}
          className={`is_${displayName} ${className || ''}`.trim()}
          aria-hidden
          {...frameProps}
          // keep hidden buttons measurable so placement reserves their actual height
          visibility={isVisible ? 'visible' : 'hidden'}
          pointerEvents={isVisible ? 'auto' : 'none'}
          zIndex={1000}
          position={strategy}
          left={x || 0}
          top={y || 0}
          width={`${(floatingRef?.current?.offsetWidth ?? 0) - 2}px`}
          onPointerEnter={composeEventHandlers(onPointerEnter as any, () => {
            let prevNow = Date.now()

            function frame() {
              const element = floatingRef?.current
              if (element) {
                const currentNow = Date.now()
                const pixelsToScroll = (currentNow - prevNow) / 2
                prevNow = currentNow

                const remainingPixels = scrollUp
                  ? element.scrollTop
                  : element.scrollHeight - element.clientHeight - element.scrollTop
                const distance = Math.min(pixelsToScroll, remainingPixels)

                // the viewport's own scroll handler flips the arrows
                element.scrollTop += scrollUp ? -distance : distance
                if (remainingPixels > pixelsToScroll) {
                  frameRef.current = requestAnimationFrame(frame)
                }
              }
            }

            stopScroll()
            frameRef.current = requestAnimationFrame(frame)
          })}
          onPointerLeave={composeEventHandlers(onPointerLeave as any, stopScroll)}
        />
      )
    }
  )
  Button.displayName = displayName
  return Button
}

export const SelectScrollUpButton = createScrollButton('up', 'SelectScrollUpButton')
export const SelectScrollDownButton = createScrollButton('down', 'SelectScrollDownButton')
