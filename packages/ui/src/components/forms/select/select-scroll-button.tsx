import { createFrontendViews } from '../../../runtime/ports/frontend'
import {
  observeSelectArrows,
  scrollSelectList,
  selectListWidth,
} from '../../../runtime/ports/select-layout'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { registerLayoutNode } from '../../../runtime/hook-ports'
import { styled } from '../../../styling/styled'
import { type ThestralUIElement } from '../../../styling/types/types'
import { View } from '../../../styling/types/native-view'
import {
  getOverflowAncestors,
  useFloatingRaw as useFloating,
  type ReferenceType,
} from '../../../runtime/overlay/positioning'
import { useComposedRefs } from '../../../runtime/refs'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import * as React from 'react'

import { useSelectContext } from './select.context'
import type {
  SelectScrollButtonProps,
  SelectScrollButtonExtraProps,
} from './select.types'

export const SelectScrollButtonFrame = styled(View, {
  displayName: 'SelectScrollButton',
})

// The list moves as one surface. Share its position samples across the arrows
// and keep scroll and viewport changes synchronous with floating placement.
function observeScrollButton(
  reference: ReferenceType,
  button: React.ComponentRef<'span'>,
  update: () => void
) {
  const owner = reference as React.ComponentRef<'span'>
  const release = registerLayoutNode(owner, update)
  return observeSelectArrows(owner, button, update, release, getOverflowAncestors)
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

      const composedRef = useComposedRefs<
        React.ComponentRef<'span'> | ThestralUIElement | null
      >(forwardedRef, refs.setFloating, arrowRef)

      const stopScroll = () => createFrontendViews('host').cancelFrame(frameRef.current)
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
          width={`${selectListWidth(floatingRef?.current) - 2}px`}
          onPointerEnter={composeEventHandlers(onPointerEnter as any, () => {
            let prevNow = Date.now()

            function frame() {
              const element = floatingRef?.current
              if (element) {
                const currentNow = Date.now()
                const pixelsToScroll = (currentNow - prevNow) / 2
                prevNow = currentNow

                if (scrollSelectList(element, pixelsToScroll, scrollUp)) {
                  frameRef.current = createFrontendViews('host').requestFrame(frame)
                }
              }
            }

            stopScroll()
            frameRef.current = createFrontendViews('host').requestFrame(frame)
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
