'use client'

import type { SnapSession } from '@thestralui/contracts/rendering/snap'
import { useMemo, useReducer, useRef, useState } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useKeyboardTarget } from '../../../runtime/overlay/keyboard'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { connectSnap } from '../../../runtime/ports/snap'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ScrollView } from '../../layout/scroll-view'
import { DrawnControlSymbol } from '../../media/icon/drawn-control-symbol'
import { nativeControlTarget } from '../../native-control-target'
import { revealChoice } from './reveal-choice'
import { enabledRow, findPrefix, snapRow, type WheelOption } from './choice-wheel.model'

type ChoiceWheelProps = {
  options: readonly WheelOption[]
  value: string
  onValueChange(value: string): void
  label: string
  direction?: 'ltr' | 'rtl'
  locale?: string
  disabled?: boolean
  readOnly?: boolean
  testID?: string
  compact?: boolean
}

const page = 50

export function ChoiceWheel(props: ChoiceWheelProps) {
  const { options, value, disabled, readOnly, label, testID, compact } = props
  const locked = disabled || readOnly
  const direction = useDirection(props.direction)
  const locale = props.locale ?? (isWeb ? pageLanguage() : undefined)
  const typography = useControlTypography('body')
  const large = useAccessibleLayout()
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const placeholder = useLeafMessage('select.placeholder', 'Select an option')
  const index = options.findIndex((item) => item.value === value)
  const selected = options[index]?.label ?? placeholder
  const number = useMemo(() => numberFormat({}, locale), [locale])
  const position = useLeafMessage('picker.position', '{label}, {index} of {total}', {
    label: selected,
    index: number.format(index + 1),
    total: number.format(options.length),
  })
  const current = Math.max(0, index)
  const [center, setCenter] = useState(current)
  const [height, setHeight] = useState(0)
  const [rowHeight, setRowHeight] = useState(48)
  const measure = useMemo(
    () =>
      options.reduce(
        (text, row) => (row.label.length > text.length ? row.label : text),
        ''
      ),
    [options]
  )
  const extent = Math.max(44, nativeControlTarget.minimum, Math.ceil(height + 12))
  // Wrapped choices need their natural heights. Restrict that list to one chunk,
  // retaining the full model for keyboard search and page jumps.
  const list = large || height > typography.token.lineHeight * 1.65 || index < 0
  const visibleCenter = Math.min(center, Math.max(0, options.length - 1))
  const start = list ? Math.floor(current / page) * page : Math.max(0, visibleCenter - 7)
  const end = Math.min(options.length, list ? start + page : center + 8)
  // The list uses natural line heights. A fixed pixel cap can cut through
  // the first or last label at accessibility font sizes.
  const visibleRows = Math.min(end - start, 5, Math.max(3, Math.floor(280 / rowHeight)))
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  const scroller = useRef<ScrollView>(null)
  const session = useRef<SnapSession | undefined>(undefined)
  const motion = useRef({ offset: current * extent, forward: true })
  const choose = useEvent((row: number) => {
    // Reconcile the scroll offset even when the owner declines a proposal.
    reconcile()
    if (locked || row === index || !options[row] || options[row].disabled) return
    props.onValueChange(options[row].value)
  })
  const move = useEvent((offset: number) => {
    const state = motion.current
    if (offset !== state.offset) state.forward = offset > state.offset
    state.offset = offset
    setCenter(Math.max(0, Math.min(options.length - 1, Math.round(offset / extent))))
  })
  const settle = useEvent((offset: number) => {
    choose(snapRow(options, offset / extent, motion.current.forward))
  })
  const align = useEvent(() => {
    setCenter(current)
    motion.current.offset = current * extent
    session.current?.moveTo(motion.current.offset)
  })
  useIsomorphicLayoutEffect(() => {
    if (list || !scroller.current) return
    const snap = connectSnap(scroller.current, move, settle)
    session.current = snap
    return () => {
      session.current = undefined
      snap.dispose()
    }
  }, [list, move, settle])
  useIsomorphicLayoutEffect(align, [
    align,
    current,
    value,
    extent,
    list,
    revision,
    locked,
    options.length,
  ])

  const before = enabledRow(options, index - 1, -1)
  const after = enabledRow(options, index + 1, 1)
  const jump = (delta: number) => snapRow(options, current + delta, delta > 0)
  // Clip only the empty slots at the ends. Keep the scroll coordinates stable
  // and the selected rows of adjacent date columns aligned.
  const leading = list ? 0 : Math.max(0, 2 - current) * extent
  const trailing = list ? 0 : Math.max(0, current + 3 - options.length) * extent
  const search = useRef({ time: 0, text: '' })
  function keyDown(key: string) {
    if (locked) return false
    const target = {
      ArrowUp: before,
      ArrowDown: after,
      ArrowLeft: direction === 'rtl' ? after : before,
      ArrowRight: direction === 'rtl' ? before : after,
      Home: enabledRow(options, 0, 1),
      End: enabledRow(options, options.length - 1, -1),
      PageUp: jump(-page),
      PageDown: jump(page),
    }[key]
    if (target != null) choose(target)
    else if (key.length === 1) {
      const now = Date.now()
      const text = (now - search.current.time < 650 ? search.current.text : '') + key
      const match = findPrefix(
        options,
        text.length === 1 ? index + 1 : current,
        text,
        locale
      )
      search.current = { time: now, text: match < 0 ? key : text }
      choose(match < 0 ? findPrefix(options, index + 1, key, locale) : match)
    } else return false
    return true
  }
  const [target, setTarget] = useState<ThestralUIElement | null>(null)
  useKeyboardTarget(isAndroid && !locked ? target : null, 'vertical', false, (event) => {
    if (!event.altKey && !event.ctrlKey && !event.metaKey) keyDown(event.key)
  })
  function step(up: boolean, chunk = false) {
    const row = chunk ? jump(up ? -page : page) : up ? before : after
    const unavailable = locked || row < 0 || row === index
    const name = (up ? previous : next) + (chunk ? ' ' + number.format(page) : '')
    return (
      <PresentationButton
        aria-label={name}
        accessible={false}
        tabIndex={-1}
        testID={testID && testID + (up ? '-previous' : '-next') + (chunk ? '-page' : '')}
        disabled={unavailable}
        opacity={unavailable ? 0.45 : 1}
        backgroundColor="transparent hover:background-hover press:background-press"
        minWidth={44}
        minHeight={Math.max(44, nativeControlTarget.minimum)}
        alignItems="center"
        justifyContent="center"
        onPress={() => choose(row)}
      >
        <DrawnControlSymbol name={up ? 'up' : 'down'} />
        {chunk && <Text color="color">{number.format(page)}</Text>}
      </PresentationButton>
    )
  }
  return (
    <View
      ref={isAndroid ? setTarget : undefined}
      testID={testID}
      alignSelf="stretch"
      paddingTop={compact ? leading : 0}
      paddingBottom={compact ? trailing : 0}
      minWidth={0}
      direction={direction}
      opacity={disabled ? 0.55 : 1}
      aria-label={label}
      aria-disabled={disabled}
      aria-readonly={readOnly}
      aria-valuemin={index < 0 ? 0 : 1}
      aria-valuenow={index + 1}
      aria-valuemax={options.length}
      aria-valuetext={index < 0 ? placeholder : position}
      {...(isWeb
        ? {
            role: 'spinbutton' as const,
            tabIndex: disabled ? -1 : 0,
            outlineWidth: 'focus-visible:2px' as const,
            outlineStyle: 'focus-visible:solid' as const,
            outlineColor: 'focus-visible:outline-color' as const,
            onKeyDown: (event: React.KeyboardEvent) => {
              if (!event.ctrlKey && !event.metaKey && !event.altKey && keyDown(event.key))
                event.preventDefault()
            },
          }
        : {
            accessible: true,
            accessibilityLabel: label,
            ...(isAndroid
              ? { role: 'slider' as const }
              : { accessibilityRole: 'adjustable' as const }),
            accessibilityActions: locked
              ? []
              : [{ name: 'increment' }, { name: 'decrement' }],
            onAccessibilityAction: ({
              nativeEvent,
            }: {
              nativeEvent: { actionName: string }
            }) => {
              if (nativeEvent.actionName === 'increment') choose(after)
              if (nativeEvent.actionName === 'decrement') choose(before)
            },
          })}
    >
      <View
        aria-hidden
        accessible={false}
        position="absolute"
        pointerEvents="none"
        opacity={0}
        height={1}
        overflow="hidden"
        left={6}
        right={6}
      >
        <Text
          {...typography.text}
          flexShrink={0}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          {measure}
        </Text>
      </View>
      {index < 0 && (
        <Text {...typography.text} textAlign="center" color="color">
          {placeholder}
        </Text>
      )}
      {step(true)}
      <View overflow="hidden">
        <View
          position="relative"
          marginTop={-leading}
          marginBottom={-trailing}
          height={list ? rowHeight * visibleRows : extent * 5}
        >
          {!list && (
            <View
              position="absolute"
              top={2 * extent}
              left={0}
              right={0}
              height={extent}
              pointerEvents="none"
              borderColor="outline-color"
              backgroundColor="color/10"
              borderRadius={10}
              borderWidth={1}
            />
          )}
          <ScrollView
            key={list ? start : 'wheel'}
            ref={scroller}
            testID={testID && testID + '-scroll'}
            tabIndex={-1}
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            scrollEnabled={!disabled && (list || !readOnly)}
            bounces={false}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={list}
            scrollEventThrottle={16}
            onContentSizeChange={list ? undefined : align}
            {...(!isWeb && {
              onScroll: (event) => session.current?.onScroll?.(event),
              onScrollBeginDrag: () => session.current?.onScrollBeginDrag?.(),
              onScrollEndDrag: (event) => session.current?.onScrollEndDrag?.(event),
              onMomentumScrollEnd: (event) =>
                session.current?.onMomentumScrollEnd?.(event),
            })}
          >
            {!list && <View height={(start + 2) * extent} />}
            {options.slice(start, end).map((row, offset) => {
              const i = start + offset
              return (
                <View
                  key={row.value}
                  testID={row.testID}
                  tabIndex={-1}
                  onLayout={
                    list && i === current
                      ? ({ nativeEvent: { layout } }) => {
                          if (layout.height > 0) setRowHeight(layout.height)
                          revealChoice(scroller, layout)
                        }
                      : undefined
                  }
                  height={list ? undefined : extent}
                  minHeight={list ? 48 : undefined}
                  paddingHorizontal={6}
                  paddingVertical={list ? 6 : 0}
                  alignItems="center"
                  justifyContent="center"
                  opacity={row.disabled ? 0.5 : 1}
                  borderRadius={list ? 10 : undefined}
                  backgroundColor={list && i === index ? 'color/10' : undefined}
                  cursor={locked || row.disabled ? 'default' : 'pointer'}
                  onPress={locked || row.disabled ? undefined : () => choose(i)}
                >
                  <Text {...typography.text} textAlign="center" color="color">
                    {row.label}
                  </Text>
                </View>
              )
            })}
            {!list && <View height={(options.length - end + 2) * extent} />}
          </ScrollView>
        </View>
      </View>
      {step(false)}
      {!compact && options.length > page && (
        <View flexDirection="row" justifyContent="space-between">
          {step(true, true)}
          {step(false, true)}
        </View>
      )}
    </View>
  )
}
