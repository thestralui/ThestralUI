import { pointerBounds, captureDrag } from '../../../runtime/ports/drag'
import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { View } from '../../../styling/types/native-view'
import { useDirection } from '../../../hooks/use-direction'
import { useRef, type PointerEvent } from 'react'
import type { AccessibilityActionEvent } from '../../../styling/ports/native-host'
import {
  pageCellWidth,
  pageDotSize,
  pageMarkGap,
  pageRange,
  pillMarkers,
  type PageIndicatorProps,
} from './page-indicator.types'
import { Glass } from '../../surfaces/glass/glass.same-style'
import { minimumControlSize } from '../../overlays/presentation/presentation-metrics'

const actions = [{ name: 'increment' }, { name: 'decrement' }] as const

export function DrawnPageIndicator(
  props: Parameters<typeof DrawnPageIndicatorContent>[0]
) {
  if (!useDrawnControl('PageIndicator', 'DrawnPageIndicator')) return null
  return <DrawnPageIndicatorContent {...props} />
}

function DrawnPageIndicatorContent({
  compact = false,
  androidActiveShape,
  count,
  page,
  onPageChange,
  accessibilityLabel,
  valueText,
  testID,
  direction,
  Frame = View,
  decorative = false,
}: PageIndicatorProps & { Frame?: typeof View; decorative?: boolean }) {
  const dir = useDirection(direction)
  const { total, index, visible, start } = pageRange(count, page)
  const marks =
    isAndroid && compact && androidActiveShape === 'pill'
      ? pillMarkers(visible, index - start)
      : undefined
  const pointer = useRef<{ id: number; x: number; page: number; last: number } | null>(
    null
  )
  if (total < 2) return null

  function beginDrag(event: PointerEvent<React.ComponentRef<'span'>>) {
    if (event.button !== 0 || !event.isPrimary) return
    const rect = pointerBounds(event.currentTarget)
    const local = (event.clientX - rect.left - (rect.width - visible * 16) / 2) / 16
    const slot = Math.max(0, Math.min(visible - 1, Math.floor(local)))
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      page: start + (dir === 'rtl' ? visible - slot - 1 : slot),
      last: index,
    }
  }

  function moveDrag(event: PointerEvent<React.ComponentRef<'span'>>) {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return
    const distance = (event.clientX - drag.x) * (dir === 'rtl' ? -1 : 1)
    if (!captureDrag(event.currentTarget, event.pointerId, Math.abs(distance) >= 5))
      return
    const next = Math.max(0, Math.min(total - 1, drag.page + Math.round(distance / 16)))
    if (drag.last !== next) {
      drag.last = next
      onPageChange(next)
    }
  }
  function select(next: number) {
    if (next >= 0 && next < total && next !== index) onPageChange(next)
  }
  const Track = compact ? View : Glass
  return (
    <Frame
      testID={testID}
      accessible={!decorative}
      {...(!decorative && {
        // Android's legacy adjustable tag dispatches the action but returns
        // the View's failed scroll result. The slider role also maps to SeekBar.
        ...(isAndroid
          ? { role: 'slider' as const }
          : { accessibilityRole: 'adjustable' as const }),
        'aria-label': accessibilityLabel,
        'aria-valuemin': 1,
        'aria-valuemax': total,
        'aria-valuenow': index + 1,
        'aria-valuetext': valueText,
        tabIndex: 0 as const,
      })}
      {...(!isWeb &&
        !decorative && {
          accessibilityValue: { min: 1, max: total, now: index + 1, text: valueText },
          accessibilityActions: actions,
          onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
            if (nativeEvent.actionName === 'increment') select(index + 1)
            if (nativeEvent.actionName === 'decrement') select(index - 1)
          },
        })}
      {...(isWeb && {
        touchAction: 'pan-y' as const,
        onClick: (event) => {
          const dot = (
            event.target as NonNullable<React.ComponentRef<'span'>['parentElement']>
          ).closest?.('[data-page-index]')
          if (dot) select(Number(dot.getAttribute('data-page-index')))
        },
        onPointerDown: beginDrag,
        onPointerMove: moveDrag,
        onPointerUp: () => {
          pointer.current = null
        },
        onPointerCancel: () => {
          pointer.current = null
        },
      })}
      onKeyDown={
        isWeb
          ? (event) => {
              const step = dir === 'rtl' ? -1 : 1
              const next = {
                ArrowRight: index + step,
                ArrowLeft: index - step,
                ArrowUp: index + 1,
                ArrowDown: index - 1,
                Home: 0,
                End: total - 1,
              }[event.key]
              if (next === undefined) return
              event.preventDefault()
              select(next)
            }
          : undefined
      }
      direction={dir}
      height={minimumControlSize}
      minWidth={
        marks
          ? Math.max(minimumControlSize, visible * pageCellWidth)
          : isAndroid
            ? minimumControlSize
            : undefined
      }
      alignItems="center"
      justifyContent="center"
      borderRadius="8"
    >
      <Track
        {...(!compact && {
          glassStyle: 'clear' as const,
          tint: 'color/90' as const,
          opaqueTint: 'Keep the page markers legible over photographs.',
          surface: 'color' as const,
        })}
        flexDirection="row"
        alignItems="center"
        justifyContent="center"
        paddingHorizontal={compact ? 0 : '2'}
        borderRadius="7"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: visible }, (_, offset) => {
          const value = start + offset
          const selected = value === index
          const mark = marks?.[offset]
          return (
            <View
              key={value}
              width={mark ? mark + pageMarkGap : pageCellWidth}
              height={compact ? 44 : 28}
              alignItems="center"
              justifyContent="center"
              accessible={false}
              data-page-index={isWeb ? value : undefined}
              cursor="pointer"
            >
              <View
                pointerEvents="none"
                width={mark ?? (selected ? 8 : pageDotSize)}
                height={mark ? Math.min(mark, pageDotSize) : selected ? 8 : pageDotSize}
                borderRadius="2"
                backgroundColor={
                  compact
                    ? selected
                      ? 'color'
                      : isAndroid
                        ? 'color/50'
                        : 'color/45'
                    : selected
                      ? 'background'
                      : 'background/66'
                }
              />
            </View>
          )
        })}
      </Track>
    </Frame>
  )
}
