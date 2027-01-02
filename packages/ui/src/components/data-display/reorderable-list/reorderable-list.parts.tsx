'use client'

import { ControlSymbol } from '../../media/icon/control-symbol'
import { Fragment, useCallback, useId, useRef, useState, type ComponentRef } from 'react'
import { formatControlMessage } from '@thestralui/core/messages'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDragRevision, useDragSession } from '../../../behaviors/gestures/drag-session'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { containsTarget } from '../../../runtime/overlay/roving'
import { pointerBounds } from '../../../runtime/ports/drag'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { FieldBoundary } from '../../forms/field/field-boundary'
import { useValueField } from '../../forms/field/use-value-field'
import { ScrollView } from '../../layout/scroll-view'
import { CardInteraction } from '../../surfaces/card/card-interaction'
import { performHaptic, requestReaderFocus } from '../../surfaces/glass/system-appearance'
import { moveItem, reconcileOrder, sameOrder } from './reorderable-list.model'
import type { ReorderableListProps } from './reorderable-list.types'

type Move = { id: string; from: number; to: number }
type Transfer = { id: string; token: string; touch: boolean }
type Host = ComponentRef<'span'>
type HandleProps = {
  id: string
  label: string
  token: string
  testID?: string
  system: boolean
  active: boolean
  register(node: View | null): void
  start(touch: boolean): boolean
  center(): number
  over(y: number): void
  finish(): void
  drop(token: string): void
  cancel(touch: boolean): void
}

function Handle({
  id,
  label,
  token,
  testID,
  system,
  active,
  register,
  start,
  center,
  over,
  finish,
  drop,
  cancel,
}: HandleProps) {
  const frame = useRef<View>(null)
  const top = useRef(0)
  const drag = useDragSession({
    axis: 'y',
    touchOnly: true,
    owner: token,
    onStart() {
      // UIKit and Android can take ownership first through the local card
      // transfer. A finger pan on the grip also works without a system lift.
      if (start(true))
        top.current = isWeb ? pointerBounds(frame.current as Host).top : center()
    },
    onMove({ y, dy }) {
      over(top.current + (isWeb ? y : dy))
    },
    onEnd({ y, dy }) {
      over(top.current + (isWeb ? y : dy))
      finish()
    },
    onCancel() {
      cancel(true)
    },
  })
  return drag.wrap(
    <View
      ref={(node) => {
        frame.current = node
        register(node)
      }}
      tabIndex={-1}
      aria-label={label}
      {...drag.handlers}
      minWidth={48}
      minHeight={48}
      justifyContent="center"
    >
      <CardInteraction
        value={token}
        onDragChange={(moving) => (moving ? start(false) : cancel(false))}
        onDrop={drop}
        testID={testID && testID + '-handle-' + id}
      >
        <View
          pointerEvents="none"
          minWidth={48}
          minHeight={48}
          alignItems="center"
          justifyContent="center"
          borderRadius={system ? 24 : 8}
          backgroundColor={active ? 'color/15' : 'transparent'}
          cursor="grab"
        >
          <View aria-hidden gap={3} opacity={active ? 1 : 0.7}>
            {[0, 1, 2].map((line) => (
              <View
                key={line}
                width={20}
                height={2}
                borderRadius={1}
                backgroundColor="color"
              />
            ))}
          </View>
        </View>
      </CardInteraction>
    </View>
  )
}

export function ReorderableList<T>(props: ReorderableListProps<T>) {
  const { items, getKey, getLabel, renderItem, loading, error, label, testID } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const actions = useControlTypography('label')
  const listID = useId()
  const byID = new Map<string, T>()
  for (const item of items) {
    const key = getKey(item)
    if (!byID.has(key)) byID.set(key, item)
  }
  const [preferred, change] = useControllableState<readonly string[]>({
    prop: props.value,
    defaultProp: props.defaultValue ?? [...byID.keys()],
    preventUpdate: props.disabled || props.readOnly,
    notifyOnEdit: true,
    onChange: (next) => props.onValueChange?.(next),
  })
  // A removed item loses its former position. When it returns, append it
  // like any other new ID unless the owner specifies a position.
  const [previous, save] = useState(() => ({
    preferred,
    order: preferred,
    rows: preferred.map((id) => ({ id })),
  }))
  const basis =
    props.value === undefined && previous.preferred === preferred
      ? previous.order
      : preferred
  const canonical = reconcileOrder(byID.keys(), basis)
  const order = sameOrder(previous.order, canonical) ? previous.order : canonical
  const rows = previous.order === order ? previous.rows : order.map((id) => ({ id }))
  if (previous.preferred !== preferred || previous.order !== order)
    save({ preferred, order, rows })
  const [message, say] = useState('')
  const status = useStatus(message)
  const format = numberFormat({}, props.locale ?? (isWeb ? pageLanguage() : undefined))
  const moved = useLeafMessage('reorder.moved', '{label}, position {index} of {total}')
  const up = useLeafMessage('reorder.up', 'Move {label} up')
  const down = useLeafMessage('reorder.down', 'Move {label} down')
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const busy = useLeafMessage('kit.loading', 'Loading')
  const next = useLeafMessage('kit.next', 'Next')
  const back = useLeafMessage('kit.previous', 'Previous')
  const append = useLeafMessage('card.dropHere', 'Drop here')
  const proposed = useRef<Move | undefined>(undefined)
  const [focused, focus] = useState<string>()
  const [restore, setRestore] = useState<string>()
  const handles = useRef(new Map<string, View>())
  const cells = useRef(new Map<string, View>())
  const field = useValueField<readonly string[], View>(
    { ...props, value: order, onValueChange: change },
    [],
    {
      equals: sameOrder,
      onAccept() {
        const move = proposed.current
        proposed.current = undefined
        if (!move || !byID.has(move.id)) return
        const { id, from, to } = move
        focus(id)
        setRestore(id)
        say(
          formatControlMessage(moved, {
            label: getLabel(byID.get(id)!),
            index: format.format(to + 1),
            total: format.format(order.length),
          })
        )
        if (!isWeb) performHaptic('selection')
        props.onMove?.(id, from, to)
      },
    }
  )
  const { disabled, readOnly, groupProps } = field
  const locked = disabled || readOnly || !!loading || !!error || order.length < 2
  const scope = listID + ':' + useDragRevision(order, locked) + ':'
  const [source, setSource] = useState<string>()
  const active = order.indexOf(source ?? focused ?? order[0])
  const list = useListWindow(rows, active, 60, 300)
  // On Android a long virtual list flashes a tiny scroll thumb at first layout.
  // The page buttons already indicate that more rows are available.
  const paged = order.length > 50
  const [target, point] = useState<number>()
  const current = useRef<Transfer | undefined>(undefined)
  const dropIndex = useRef<number>(-1)
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const scroller = useRef<ScrollView | null>(null)
  const attach = list.scrollProps.ref
  const registerScroll = useCallback(
    (node: ScrollView | null) => {
      scroller.current = node
      attach(node)
    },
    [attach]
  )
  const scrollY = useRef(0)
  const viewport = useRef(0)
  const layouts = useRef(new WeakMap<View, { y: number; height: number }>())
  function rowBox(id: string) {
    const node = cells.current.get(id)
    if (!node) return
    if (isWeb) return pointerBounds(node as Host)
    const layout = layouts.current.get(node)
    if (layout) return { top: layout.y - scrollY.current, height: layout.height }
  }
  const cursor = useRef(0)
  const reset = useEvent(() => {
    clearInterval(timer.current)
    timer.current = undefined
    current.current = undefined
    setSource(undefined)
    point(undefined)
    dropIndex.current = -1
  })
  useIsomorphicLayoutEffect(() => {
    reset()
    return () => clearInterval(timer.current)
  }, [scope, reset])
  useIsomorphicLayoutEffect(() => {
    if (restore === undefined) return
    const cell = handles.current.get(restore) ?? cells.current.get(restore)
    if (cell) {
      cell.focus()
      if (!isWeb) requestReaderFocus(cell)
      setRestore(undefined)
    }
  }, [restore, list.rows])
  function move(id: string, to: number) {
    const from = order.indexOf(id)
    const next = moveItem(order, from, to)
    reset()
    if (locked || next === order) return
    proposed.current = { id, from, to }
    field.setValue(next)
  }
  function accept(token: string, index: number, touch = false) {
    const session = current.current
    if (
      !session ||
      session.touch !== touch ||
      session.token !== token ||
      !token.startsWith(scope)
    )
      return
    move(session.id, index)
  }
  const hit = useEvent((y: number, tick = false) => {
    const scroll = scroller.current
    if (!current.current?.touch || !scroll) return
    cursor.current = y
    const bounds = isWeb ? pointerBounds(scroll) : { top: 0, bottom: viewport.current }
    let best = Infinity
    let index = -1
    let height = 60
    for (const row of list.rows) {
      const box = rowBox(order[row.index])
      if (!box) continue
      const distance = Math.abs(box.top + box.height / 2 - y)
      if (distance < best) {
        index = row.index
        height = box.height || height
        best = distance
      }
    }
    dropIndex.current = index
    point(index)
    if (tick) {
      const sign = y < bounds.top + 32 ? -1 : y > bounds.bottom - 32 ? 1 : 0
      if (sign)
        scroll.scrollTo({
          y: Math.max(0, scrollY.current + sign * height),
          animated: false,
        })
    }
  })
  function jump(index: number) {
    const id = order[Math.min(order.length - 1, Math.max(0, index))]
    focus(id)
    setRestore(id)
  }
  const state = error || (loading ? busy : order.length ? undefined : empty)
  return (
    <FieldBoundary>
      <View
        {...groupProps}
        onFocus={field.onFocus}
        tabIndex={-1}
        ref={order.length ? undefined : field.controlRef}
        style={props.style}
        testID={testID}
        direction={direction}
        gap={4}
        role="group"
        aria-label={label}
        aria-disabled={disabled}
        aria-busy={!!loading && !error}
        onBlur={(event) => {
          if (!isWeb || !containsTarget(event.currentTarget, event.relatedTarget))
            field.onBlur()
        }}
      >
        {!field.inField && (
          <Text color="color" {...typography.text}>
            {label}
          </Text>
        )}
        {state !== undefined && (
          <Text role={error ? 'alert' : 'status'} {...typography.text} color="color">
            {state}
          </Text>
        )}
        <ScrollView
          {...list.scrollProps}
          nestedScrollEnabled
          showsVerticalScrollIndicator={isAndroid && paged ? false : undefined}
          role="list"
          ref={registerScroll}
          onLayout={(event) => {
            viewport.current = event.nativeEvent.layout.height
            list.scrollProps.onLayout(event)
          }}
          onScroll={(event) => {
            scrollY.current = event.nativeEvent.contentOffset.y
            list.scrollProps.onScroll(event)
          }}
        >
          {list.rows.map(({ index, gap, onLayout }) => {
            const id = order[index]
            const item = byID.get(id)!
            const name = getLabel(item)
            const token = scope + id
            return (
              <Fragment key={id}>
                {!!gap && <View height={gap} />}
                <View
                  role="listitem"
                  tabIndex={-1}
                  aria-label={name}
                  aria-posinset={index + 1}
                  aria-setsize={order.length}
                  onLayout={(event) => {
                    const node = cells.current.get(id)
                    if (!isWeb && node)
                      layouts.current.set(node, event.nativeEvent.layout)
                    onLayout(event)
                  }}
                  onFocus={() => focus(id)}
                  ref={(node) => {
                    if (node) cells.current.set(id, node)
                    else cells.current.delete(id)
                    if (!index && locked) field.controlRef.current = node
                  }}
                  testID={testID && testID + '-row-' + id}
                  flexDirection="row"
                  alignItems="center"
                  gap={4}
                  minHeight={60}
                  flexWrap="wrap"
                  borderTopWidth={target === index ? 3 : 1}
                  borderColor={target === index ? 'color' : 'border-color'}
                  {...(isWeb && {
                    onDragOver: () => {
                      if (current.current) point(index)
                    },
                  })}
                >
                  {!locked && (
                    <Handle
                      id={id}
                      label={name}
                      token={token}
                      system={system}
                      testID={testID}
                      active={source === id}
                      register={(node) => {
                        if (node) handles.current.set(id, node)
                        else handles.current.delete(id)
                        if (!index) field.controlRef.current = node
                      }}
                      center={() => {
                        const box = rowBox(id)
                        return box ? box.top + box.height / 2 : 0
                      }}
                      start={(touch) => {
                        if (current.current) return false
                        current.current = { id, token, touch }
                        setSource(id)
                        if (touch)
                          timer.current = setInterval(
                            () => hit(cursor.current, true),
                            150
                          )
                        return true
                      }}
                      cancel={(touch) => {
                        if (
                          current.current?.token === token &&
                          current.current.touch === touch
                        )
                          reset()
                      }}
                      over={hit}
                      finish={() => accept(token, dropIndex.current, true)}
                      drop={(value) => accept(value, index)}
                    />
                  )}
                  <View flex={1} minWidth={0}>
                    {renderItem(item, index)}
                  </View>
                  {order.length > 1 &&
                    !readOnly &&
                    ([-1, 1] as const).map((delta) => {
                      if (index + delta < 0 || index + delta >= order.length)
                        return <View key={delta} width={48} height={48} aria-hidden />
                      const arrow = delta < 0 ? 'up' : 'down'
                      return (
                        <Button
                          key={delta}
                          native={system}
                          type="button"
                          variant="quiet"
                          height={48}
                          width={48}
                          padding={0}
                          icon={isWeb ? <ControlSymbol name={arrow} /> : arrow}
                          testID={testID && testID + (delta < 0 ? '-up-' : '-down-') + id}
                          aria-label={formatControlMessage(delta < 0 ? up : down, {
                            label: name,
                          })}
                          disabled={locked}
                          onPress={() => move(id, index + delta)}
                        />
                      )
                    })}
                </View>
              </Fragment>
            )
          })}
          {!!list.tail && <View height={list.tail} />}
          {!locked && (
            <CardInteraction
              testID={testID && testID + '-end'}
              onDrop={(value) => accept(value, order.length - 1)}
            >
              <View minHeight={source !== undefined ? 48 : 1} justifyContent="center">
                {source !== undefined && (
                  <Text {...typography.text} color="color">
                    {append}
                  </Text>
                )}
              </View>
            </CardInteraction>
          )}
        </ScrollView>
        {paged && (
          <View flexDirection="row" flexWrap="wrap" gap={8}>
            <Button
              testID={testID && testID + '-previous'}
              type="button"
              variant="quiet"
              minHeight={48}
              maxWidth="100%"
              textProps={isWeb || !system ? actions.text : undefined}
              native={system}
              disabled={disabled || active <= 0}
              onPress={() => jump(active - 50)}
            >
              {back}
            </Button>
            <Button
              testID={testID && testID + '-next'}
              type="button"
              variant="quiet"
              minHeight={48}
              maxWidth="100%"
              textProps={isWeb || !system ? actions.text : undefined}
              native={system}
              disabled={disabled || active >= order.length - 1}
              onPress={() => jump(active + 50)}
            >
              {next}
            </Button>
          </View>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
