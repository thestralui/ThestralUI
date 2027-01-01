'use client'

import { ControlSymbol } from '../../media/icon/control-symbol'
import { useId, useRef, useState } from 'react'
import type { DragPoint } from '@thestralui/contracts/input/drag'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDragSession } from '../../../behaviors/gestures/drag-session'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useKeyboardTarget } from '../../../runtime/overlay/keyboard'
import { containsTarget } from '../../../runtime/overlay/roving'
import { ThestralUIProvider as frames } from '../../../runtime/ports/component-host'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { View } from '../../../styling/types/native-view'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ScrollView } from '../scroll-view'
import { Separator } from '../separator'
import { handleSize, paneKey, paneRange } from './resizable-panes.model'
import type { ResizablePanesProps } from './resizable-panes.types'

export function ResizablePanes(props: ResizablePanesProps) {
  const { orientation = 'horizontal', testID, label, disabled } = props
  const direction = useDirection(props.direction)
  const horizontal = orientation === 'horizontal'
  const system = useLook(props.native)
  const sign = horizontal && direction === 'rtl' ? -1 : 1
  const id = useId()
  const [layout, measure] = useState<{ width: number; height: number }>()
  const size = horizontal ? layout?.width : layout?.height
  const cross = horizontal ? layout?.height : layout?.width
  const { min, max, stacked, available, clamp } = paneRange(
    size,
    props.minFirst,
    props.minSecond
  )
  const step =
    props.step && Number.isFinite(props.step) && props.step > 0 ? props.step : 5
  const [preferred, request] = useControllableState({
    prop: props.value,
    defaultProp: props.defaultValue ?? 50,
    notifyOnEdit: true,
    onChange: (next: number) => props.onValueChange?.(next),
  })
  const value = clamp(preferred)
  const [target, setTarget] = useState<View | null>(null)
  const [dragging, setDragging] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tapped, setTapped] = useState(false)
  const showActions = !disabled && (hovered || focused || tapped)
  const start = useRef(value)
  const last = useRef(value)
  const pending = useRef<number | undefined>(undefined)
  const frame = useRef<number | undefined>(undefined)
  const percent = numberFormat(
    { style: 'percent', maximumFractionDigits: 1 },
    props.locale ?? (isWeb ? pageLanguage() : undefined)
  ).format(value / 100)
  const name = useLeafMessage('panes.resize', 'Resize {label}', { label })
  const text = useLeafMessage('panes.first', 'First pane {percent}', { percent })
  const less = useLeafMessage('panes.less', 'Decrease first pane')
  const more = useLeafMessage('panes.more', 'Increase first pane')
  function clear() {
    if (frame.current !== undefined) frames.cancelFrame(frame.current)
    frame.current = undefined
    pending.current = undefined
  }
  function at(point: DragPoint) {
    return clamp(
      start.current + (sign * (horizontal ? point.dx : point.dy) * 100) / (available || 1)
    )
  }
  const flush = useEvent((next: number) => {
    clear()
    if (next === last.current) return
    last.current = next
    request(next)
  })
  const drag = useDragSession({
    axis: horizontal ? 'x' : 'y',
    disabled: disabled || stacked || !available,
    owner: sign * (size ?? 0),
    onTap() {
      setTapped((visible) => !visible)
    },
    onStart() {
      start.current = last.current = value
      setDragging(true)
    },
    onMove(point) {
      pending.current = at(point)
      frame.current ??= frames.requestFrame(() => {
        if (pending.current !== undefined) flush(pending.current)
      })
    },
    onEnd(point) {
      const next = at(point)
      flush(next)
      setDragging(false)
      props.onResizeEnd?.(next)
    },
    onCancel() {
      clear()
      setDragging(false)
      if (last.current !== start.current) request(start.current)
    },
  })
  function adjust(n: number) {
    const next = clamp(n)
    if (disabled || stacked || value === next) return
    request(next)
    props.onResizeEnd?.(next)
  }
  function key(key: string) {
    if (key === 'Escape' && dragging) {
      drag.release()
      return true
    }
    const next = paneKey(key, horizontal, sign, value, step)
    if (next === undefined) return false
    adjust(next)
    return true
  }
  useKeyboardTarget(!isWeb && !disabled ? target : null, orientation, false, (event) =>
    key(event.key)
  )
  const tracks =
    'minmax(0,' + value + 'fr) ' + handleSize + 'px minmax(0,' + (100 - value) + 'fr)'
  const template = stacked ? 'minmax(0,1fr) minmax(0,1fr)' : tracks
  const row = horizontal && !stacked
  const controls = cross === undefined || cross >= 3 * handleSize
  function button(delta: number) {
    const decrease = delta < 0
    const locked = disabled || (decrease ? value <= min : value >= max)
    return (
      <PresentationButton
        backgroundColor="transparent hover:background-hover press:background-press"
        width={handleSize}
        height={handleSize}
        flexShrink={0}
        borderRadius={system ? 24 : 8}
        testID={testID && testID + (decrease ? '-less' : '-more')}
        aria-label={decrease ? less : more}
        disabled={locked}
        opacity={locked ? 0.45 : 1}
        onPress={() => adjust(value + delta * step)}
      >
        <ControlSymbol name={decrease ? 'minus' : 'plus'} baseSize="label" />
      </PresentationButton>
    )
  }
  function pane(first: boolean) {
    return (
      <View
        id={first ? id : undefined}
        testID={testID && testID + (first ? '-first' : '-second')}
        minHeight={0}
        minWidth={0}
        overflow="hidden"
        onTouchStart={tapped ? () => setTapped(false) : undefined}
        {...(!isWeb && { flex: stacked ? 1 : first ? value : 100 - value })}
      >
        <ScrollView nestedScrollEnabled flex={1}>
          {first ? props.first : props.second}
        </ScrollView>
      </View>
    )
  }
  return (
    <View
      testID={testID}
      direction={direction}
      width="100%"
      height={280}
      style={props.style}
      onLayout={({ nativeEvent: { layout } }) =>
        layout.width &&
        layout.height &&
        measure((old) =>
          old?.width === layout.width && old.height === layout.height ? old : layout
        )
      }
      {...(isWeb
        ? {
            display: 'grid' as const,
            gridTemplateColumns: row ? template : 'minmax(0,1fr)',
            gridTemplateRows: row ? 'minmax(0,1fr)' : template,
          }
        : { flexDirection: row ? ('row' as const) : ('column' as const) })}
    >
      {pane(true)}
      {!stacked && (
        <View
          flexDirection={horizontal ? 'column' : 'row'}
          alignItems="stretch"
          position="relative"
          {...(isWeb && {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
            onFocus: () => setFocused(true),
            onBlur: (event) => {
              if (containsTarget(event.currentTarget, event.relatedTarget)) return
              setFocused(false)
              setTapped(false)
            },
          })}
          {...(horizontal ? { width: handleSize } : { height: handleSize })}
        >
          {showActions && controls && button(-1)}
          {drag.wrap(
            <View
              ref={setTarget}
              testID={testID && testID + '-handle'}
              {...drag.handlers}
              role={isWeb ? 'separator' : isAndroid ? 'slider' : undefined}
              tabIndex={disabled ? -1 : 0}
              aria-label={name}
              aria-controls={id}
              aria-orientation={horizontal ? 'vertical' : 'horizontal'}
              aria-valuetext={text}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={value}
              aria-disabled={disabled}
              {...(!isWeb && {
                accessible: true,
                accessibilityRole: 'adjustable' as const,
                accessibilityValue: { min, max, now: value, text },
                accessibilityActions: disabled
                  ? []
                  : [{ name: 'increment' }, { name: 'decrement' }],
                onAccessibilityAction: ({ nativeEvent }) =>
                  adjust(value + (nativeEvent.actionName === 'increment' ? step : -step)),
              })}
              onKeyDown={
                isWeb
                  ? (event) => {
                      if (key(event.key)) event.preventDefault()
                    }
                  : undefined
              }
              cursor={disabled ? 'default' : horizontal ? 'col-resize' : 'row-resize'}
              flex={1}
              backgroundColor={dragging ? 'color/10' : 'transparent'}
              position="relative"
              alignItems="center"
              justifyContent="center"
              outlineColor="focus-visible:outline-color"
              outlineWidth="focus-visible:2px"
              outlineStyle="focus-visible:solid"
              outlineOffset={-2}
            >
              <View
                position="absolute"
                inset={0}
                alignItems="center"
                justifyContent="center"
                pointerEvents="none"
                aria-hidden
              >
                <View
                  flexDirection={horizontal && system && !isWeb ? 'row' : 'column'}
                  {...(horizontal
                    ? { height: '100%' as const }
                    : { width: '100%' as const })}
                >
                  <Separator
                    native={system}
                    vertical={horizontal}
                    borderColor="border-color"
                  />
                </View>
              </View>
              <View
                width={horizontal ? 4 : 32}
                height={horizontal ? 32 : 4}
                borderRadius={2}
                backgroundColor="color"
                opacity={disabled ? 0.3 : 0.72}
              />
            </View>
          )}
          {showActions && controls && button(1)}
          {showActions && !controls && (
            <View
              position="absolute"
              bottom={0}
              insetInlineEnd={0}
              flexDirection={horizontal ? 'row' : 'column'}
              backgroundColor="background"
            >
              {button(-1)}
              {button(1)}
            </View>
          )}
        </View>
      )}
      {pane(false)}
    </View>
  )
}
