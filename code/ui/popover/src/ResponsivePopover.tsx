import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { LayoutMeasurementController, useTheme, View } from '@thestralui/core'
import { Dismissable } from '@thestralui/dismissable'
import { FocusScope } from '@thestralui/focus-scope'
import { Portal } from '@thestralui/portal'
import { RemoveScroll } from '@thestralui/remove-scroll'
import { useRef, useState, type CSSProperties } from 'react'
import type { ResponsivePopoverProps } from './responsivePopoverTypes'

export const popoverContentInset = {}

const margin = 16
const gap = 8
const compactWidth = 640
const arrowSize = 12

function externalAnchor(id: string | undefined) {
  if (!id) return null
  return (
    document.getElementById(id) ??
    Array.from(document.querySelectorAll<HTMLElement>('[data-testid]')).find(
      (node) => node.dataset.testid === id
    )
  )
}

export function ResponsivePopover({
  open,
  onOpenChange,
  anchorID,
  anchorRef,
  anchorRect,
  children,
  label,
  dismissible,
  keepMounted,
}: ResponsivePopoverProps) {
  const theme = useTheme()
  const [panel, setPanel] = useState<HTMLElement | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [position, setPosition] = useState<{
    frame: CSSProperties
    arrow?: { x: number; y: number; side: 'top' | 'bottom' }
  }>({ frame: {} })
  const surface = theme.surface ? 'surface' : 'background'
  useIsomorphicLayoutEffect(() => {
    if (!open) return
    const trigger = externalAnchor(anchorID) ?? (anchorRef.current as HTMLElement | null)
    returnFocus.current = trigger
    const layout = () => {
      const viewport = window.visualViewport
      const height = viewport?.height || window.innerHeight
      const width = viewport?.width || window.innerWidth
      const top = viewport?.offsetTop || 0
      const left = viewport?.offsetLeft || 0
      if (width < compactWidth) {
        setPosition({
          frame: {
            position: 'fixed',
            left,
            width,
            bottom: Math.max(0, window.innerHeight - height - top),
            maxHeight: height - margin,
            borderRadius: '20px 20px 0 0',
            paddingBottom: 'env(safe-area-inset-bottom)',
          },
        })
        return
      }
      const rect = anchorRect ?? trigger?.getBoundingClientRect()
      const panelWidth = Math.min(360, width - 2 * margin)
      const panelHeight = Math.min(panel?.offsetHeight || 0, height - 2 * margin)
      const x = rect
        ? Math.max(
            left + margin,
            Math.min(rect.x + rect.width - panelWidth, left + width - margin - panelWidth)
          )
        : left + (width - panelWidth) / 2
      const below = rect ? rect.y + rect.height + gap : 0
      const y = rect
        ? below + panelHeight <= top + height - margin
          ? below
          : rect.y - panelHeight - gap
        : top + (height - panelHeight) / 2
      const panelTop = Math.max(
        top + margin,
        Math.min(y, top + height - panelHeight - margin)
      )
      const belowAnchor = !!rect && panelTop >= rect.y + rect.height
      const aboveAnchor = !!rect && panelTop + panelHeight <= rect.y
      const arrow =
        rect && (belowAnchor || aboveAnchor)
          ? {
              x: Math.max(
                x + margin,
                Math.min(
                  rect.x + (rect.width - arrowSize) / 2,
                  x + panelWidth - margin - arrowSize
                )
              ),
              y: (belowAnchor ? panelTop : panelTop + panelHeight) - arrowSize / 2,
              side: belowAnchor ? ('top' as const) : ('bottom' as const),
            }
          : undefined
      setPosition({
        arrow,
        frame: {
          position: 'fixed',
          width: panelWidth,
          left: x,
          top: panelTop,
          maxHeight: height - 2 * margin,
        },
      })
    }
    layout()
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(layout) : undefined
    if (panel) observer?.observe(panel)
    if (trigger) observer?.observe(trigger)
    window.addEventListener('resize', layout)
    window.addEventListener('scroll', layout, true)
    window.visualViewport?.addEventListener('resize', layout)
    window.visualViewport?.addEventListener('scroll', layout)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', layout)
      window.removeEventListener('scroll', layout, true)
      window.visualViewport?.removeEventListener('resize', layout)
      window.visualViewport?.removeEventListener('scroll', layout)
    }
  }, [open, anchorID, anchorRect, anchorRef, panel])

  if (!open && !keepMounted) return null
  return (
    <Portal hidden={!open} stackZIndex={100000} accessibilityViewIsModal={open}>
      <LayoutMeasurementController disable={!open}>
        <View
          position="absolute"
          inset={0}
          zIndex={1}
          pointerEvents={open ? 'auto' : 'none'}
          backgroundColor={theme.scrim ? 'scrim' : 'black/32'}
        />
        {open && position.arrow && (
          <View
            aria-hidden
            data-popover-arrow={position.arrow.side}
            pointerEvents="none"
            position="fixed"
            left={position.arrow.x}
            top={position.arrow.y}
            width={arrowSize}
            height={arrowSize}
            rotate="45deg"
            backgroundColor={surface}
            borderWidth={1}
            borderColor="border-color"
            zIndex={2}
          />
        )}
        <RemoveScroll enabled={open}>
          <Dismissable
            disableOutsidePointerEvents={open}
            forceUnmount={!open}
            onPointerDownOutside={(details) => {
              const event = details.event
              if (event?.button === 2 || (event?.button === 0 && event.ctrlKey)) {
                details.cancel()
              }
            }}
            onFocusOutside={(event) => event.cancel()}
            onDismiss={() => dismissible && onOpenChange(false)}
          >
            <FocusScope
              loop
              enabled={open}
              trapped={open}
              forceUnmount={!open}
              onUnmountAutoFocus={(event) => {
                if (returnFocus.current?.isConnected) {
                  event.cancel()
                  returnFocus.current.focus({ preventScroll: true })
                }
              }}
            >
              <View
                ref={setPanel as React.Ref<any>}
                role="dialog"
                aria-modal={open}
                aria-label={label}
                data-state={open ? 'open' : 'closed'}
                pointerEvents={open ? 'auto' : 'none'}
                zIndex={2}
                backgroundColor={surface}
                borderRadius="6"
                borderWidth={1}
                borderColor="border-color"
                shadowColor="shadow-color"
                shadowRadius={24}
                shadowOffset={{ width: 0, height: 12 }}
                outlineStyle="none"
                overflow="auto"
                style={position.frame}
              >
                {children}
              </View>
            </FocusScope>
          </Dismissable>
        </RemoveScroll>
      </LayoutMeasurementController>
    </Portal>
  )
}
