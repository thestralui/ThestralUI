import {
  externalAnchor,
  placementView,
  returnPopoverFocus,
  readViewport,
  readAnchor,
  readPanelHeight,
  isRightToLeft,
  observePlacement,
} from '../../../runtime/ports/placement'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { LayoutMeasurementController } from '../../../runtime/hook-ports'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/types/native-view'
import { Dismissable } from '../../../behaviors/layering/Dismissable'
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope.native'
import { Portal } from '../../../behaviors/layering/Portal'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import { useRef, useState, type CSSProperties } from 'react'
import type { ResponsivePopoverProps } from './responsive-popover-types'

export const popoverContentInset = {}

const margin = 16
const compactWidth = 640
const arrowSize = 12

export function ResponsivePopover({
  open,
  onOpenChange,
  anchorID,
  contentId,
  placement = 'bottom-end',
  width: requestedWidth = 360,
  offset: gap = 8,
  labelledBy,
  interactions,
  anchorRef,
  anchorRect,
  children,
  label,
  dismissible,
  enableRemoveScroll,
  keepMounted,
}: ResponsivePopoverProps) {
  const theme = useTheme()
  const [panel, setPanel] = useState<React.ComponentRef<'span'> | null>(null)
  const returnFocus = useRef<React.ComponentRef<'span'> | null>(null)
  const [position, setPosition] = useState<{
    frame: CSSProperties
    arrow?: { x: number; y: number; side: 'top' | 'bottom' }
  }>({ frame: {} })
  const surface = theme.surface ? 'surface' : 'background'
  useIsomorphicLayoutEffect(() => {
    if (!open) return
    const trigger =
      externalAnchor(anchorID) ?? (anchorRef.current as React.ComponentRef<'span'> | null)
    const view = placementView(trigger, panel)
    returnFocus.current = trigger
    const layout = () => {
      const { height, width, top, left, bottom } = readViewport(view)
      if (width < compactWidth) {
        setPosition({
          frame: {
            position: 'fixed',
            left,
            width,
            bottom,
            maxHeight: height - margin,
            borderRadius: '20px 20px 0 0',
            paddingBottom: 'env(safe-area-inset-bottom)',
          },
        })
        return
      }
      const rect = anchorRect ?? readAnchor(trigger)
      const panelWidth = Math.min(requestedWidth, width - 2 * margin)
      const panelHeight = Math.min(readPanelHeight(panel), height - 2 * margin)
      const [side, align] = placement.split('-')
      const rtl = isRightToLeft(view, trigger)
      const alignLeft = align === (rtl ? 'end' : 'start')
      const anchorX = !rect
        ? left + (width - panelWidth) / 2
        : rect.x +
          (align
            ? alignLeft
              ? 0
              : rect.width - panelWidth
            : (rect.width - panelWidth) / 2)
      const x = Math.max(
        left + margin,
        Math.min(anchorX, left + width - margin - panelWidth)
      )
      const below = rect ? rect.y + rect.height + gap : 0
      const above = rect ? rect.y - panelHeight - gap : 0
      const fitsBelow = below + panelHeight <= top + height - margin
      const fitsAbove = above >= top + margin
      const y = !rect
        ? top + (height - panelHeight) / 2
        : (side === 'top' ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove)
          ? above
          : below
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
    return observePlacement(view, trigger, panel, layout)
  }, [open, anchorID, anchorRect, anchorRef, panel, placement, requestedWidth, gap])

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
        <RemoveScroll enabled={open && enableRemoveScroll}>
          <Dismissable
            disableOutsidePointerEvents={open}
            forceUnmount={!open || interactions?.alwaysDisable?.dismiss}
            onEscapeKeyDown={interactions?.onEscapeKeyDown}
            onInteractOutside={interactions?.onInteractOutside}
            onPointerDownOutside={(details) => {
              interactions?.onPointerDownOutside?.(details)
              const event = details.event
              if (event?.button === 2 || (event?.button === 0 && event.ctrlKey)) {
                details.cancel()
              }
            }}
            onFocusOutside={(event) => {
              interactions?.onFocusOutside?.(event)
              event.cancel()
            }}
            onDismiss={() => dismissible && onOpenChange(false)}
          >
            <FocusScope
              loop={interactions?.trapFocus !== false}
              enabled={
                open &&
                !interactions?.disableFocusScope &&
                !interactions?.alwaysDisable?.focus
              }
              trapped={open && interactions?.trapFocus !== false}
              forceUnmount={!open}
              onMountAutoFocus={interactions?.onOpenAutoFocus}
              onUnmountAutoFocus={(event) => {
                if (interactions?.onCloseAutoFocus === false) {
                  event.cancel()
                  return
                }
                interactions?.onCloseAutoFocus?.(event)
                if (event.isCanceled) return
                returnPopoverFocus(returnFocus.current, () => event.cancel())
              }}
            >
              <View
                ref={setPanel as React.Ref<any>}
                role="dialog"
                id={contentId}
                aria-labelledby={labelledBy}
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
