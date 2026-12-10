import { isWeb, View } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { useRef, type PointerEvent } from 'react'
import type { AccessibilityActionEvent } from 'react-native'
import { pageRange, type PageIndicatorProps } from './pageIndicatorModel'
import { Glass } from './Glass'

const actions = [{ name: 'increment' }, { name: 'decrement' }] as const

export function DrawnPageIndicator({
  compact = false,
  count,
  page,
  onPageChange,
  accessibilityLabel,
  valueText,
  testID,
  direction,
  Frame = View,
}: PageIndicatorProps & { Frame?: typeof View }) {
  const dir = useDirection(direction)
  const { total, index, visible, start } = pageRange(count, page)
  const pointer = useRef<{ id: number; x: number; page: number; last: number } | null>(
    null
  )
  if (total < 2) return null

  function beginDrag(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    const rect = event.currentTarget.getBoundingClientRect()
    const local = (event.clientX - rect.left - (rect.width - visible * 16) / 2) / 16
    const slot = Math.max(0, Math.min(visible - 1, Math.floor(local)))
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      page: start + (dir === 'rtl' ? visible - slot - 1 : slot),
      last: index,
    }
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return
    const distance = (event.clientX - drag.x) * (dir === 'rtl' ? -1 : 1)
    if (Math.abs(distance) < 5 && !event.currentTarget.hasPointerCapture(event.pointerId))
      return
    event.currentTarget.setPointerCapture(event.pointerId)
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
      accessible
      accessibilityRole="adjustable"
      aria-label={accessibilityLabel}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={index + 1}
      aria-valuetext={valueText}
      {...(!isWeb && {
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
          const dot = (event.target as Element).closest?.('[data-page-index]')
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
      tabIndex={0}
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
      height={44}
      alignItems="center"
      justifyContent="center"
      borderRadius="8"
    >
      <Track
        {...(!compact && {
          glassStyle: 'clear' as const,
          tint: 'rgba(24,22,24,0.78)',
          surface: '#302c30',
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
          return (
            <View
              key={value}
              width={16}
              height={compact ? 44 : 28}
              alignItems="center"
              justifyContent="center"
              accessible={false}
              data-page-index={isWeb ? value : undefined}
              cursor="pointer"
            >
              <View
                pointerEvents="none"
                width={selected ? 8 : 6}
                height={selected ? 8 : 6}
                borderRadius="2"
                backgroundColor={
                  compact
                    ? selected
                      ? 'color'
                      : 'color/45'
                    : selected
                      ? 'white'
                      : 'white/66'
                }
              />
            </View>
          )
        })}
      </Track>
    </Frame>
  )
}
