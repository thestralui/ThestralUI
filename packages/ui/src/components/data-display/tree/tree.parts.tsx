'use client'

import { formatControlMessage } from '@thestralui/core/messages'
import { Fragment, useMemo, useRef, useState } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useActiveItem } from '../../../behaviors/collection/active-item'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isIos, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useKeyboardTarget } from '../../../runtime/overlay/keyboard'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { Button } from '../../actions/button/button.skin'
import { useSelectionField } from '../../forms/combobox/selection'
import { FieldBoundary } from '../../forms/field/field-boundary'
import { ScrollView } from '../../layout/scroll-view'
import { ListItem } from '../list-item/list-item.skin'
import { flattenTree, treeMatch, type TreeRow } from './tree.model'
import type { TreeProps } from './tree.types'

type Target = { focus(): void }

export function Tree(props: TreeProps) {
  const { nodes, testID, loading, error, multiple, label } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const rtl = direction === 'rtl'
  const locale = props.locale ?? pageLanguage?.()
  const numbers = useMemo(() => numberFormat({ useGrouping: false }, locale), [locale])
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const iconSize = useAccessibleLayout() ? 28 : Math.max(18, typography.token.size)
  const disclosureWidth = Math.max(48, iconSize + 28)
  const trailingCheck = system && isIos && rtl
  const field = useSelectionField<Target>(props, system)
  const { disabled, readOnly, controlRef, groupProps, values } = field
  const [expanded, setExpanded] = useControllableState({
    prop: props.expanded,
    defaultProp: props.defaultExpanded ?? [],
    onChange: props.onExpandedChange,
    preventUpdate: disabled,
    notifyOnEdit: true,
  })
  const unavailable = !!(loading || error)
  const { rows, indices } = useMemo(
    () => flattenTree(unavailable ? [] : nodes, new Set(expanded)),
    [nodes, expanded, unavailable]
  )
  const previous = useRef(new Map<string, string | undefined>())
  const active = useActiveItem(rows, values[0], (id) => {
    let parent = previous.current.get(id)
    while (parent && !indices.has(parent)) parent = previous.current.get(parent)
    return parent
  })
  const list = useListWindow(
    rows,
    active.index,
    Math.max(48, typography.token.lineHeight + 24),
    384
  )
  const [width, setWidth] = useState(0)
  const [nativeTarget, setNativeTarget] = useState<Target | null>(null)
  const ownsFocus = useRef(false)
  const focusRequested = useRef(false)
  const phrase = useRef({ text: '', time: 0 })
  const expand = useLeafMessage('tree.expand', 'Expand {label}')
  const collapse = useLeafMessage('tree.collapse', 'Collapse {label}')
  const retry = useLeafMessage('tree.retry', 'Retry {label}')
  const level = useLeafMessage('tree.level', 'Level {depth}')
  const busy = useLeafMessage('kit.loading', 'Loading')
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const before = useLeafMessage('kit.previous', 'Previous')
  const after = useLeafMessage('kit.next', 'Next')
  const message = error || (loading ? busy : !rows.length ? empty : undefined)
  const status = useStatus(message)
  const selectedIds = useMemo(() => new Set(values), [values])

  function disclose(row: TreeRow) {
    if (disabled || row.disabled || row.expanded === undefined) return
    setExpanded(
      row.expanded
        ? expanded.filter((id) => id !== row.id)
        : [...new Set([...expanded, row.id])]
    )
  }
  function select(row: TreeRow) {
    if (!disabled && !readOnly && !row.disabled) field.toggle(row.id)
  }
  function handleKey(key: string) {
    const row = rows[active.index]
    if (!row || disabled) return false
    if (key === 'ArrowDown') active.move(1)
    else if (key === 'ArrowUp') active.move(-1)
    else if (key === 'Home') active.first()
    else if (key === 'End') active.last()
    else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (row.expanded === false) disclose(row)
      else if (row.expanded) {
        for (
          let i = active.index + 1;
          i < rows.length && rows[i].depth > row.depth;
          i++
        ) {
          if (rows[i].parent === row.id && !rows[i].disabled) {
            active.activate(i)
            break
          }
        }
      }
    } else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (row.expanded) disclose(row)
      else if (row.parent) active.activate(indices.get(row.parent) ?? -1)
    } else if (key === 'Enter' && row.expanded && row.error && props.onRetry)
      props.onRetry(row.id)
    else if (key === ' ' || key === 'Enter') select(row)
    else if (key.length === 1) {
      const time = Date.now()
      const text = time - phrase.current.time < 650 ? phrase.current.text + key : key
      phrase.current = { text, time }
      const match = treeMatch(rows, active.index, text, locale)
      active.activate(
        match < 0 && text.length > 1 ? treeMatch(rows, active.index, key, locale) : match
      )
    } else return false
    focusRequested.current = true
    return true
  }
  const focusNative = useKeyboardTarget(
    disabled ? null : nativeTarget,
    'accordion-both',
    true,
    (e) => {
      if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key !== 'Enter') handleKey(e.key)
    }
  )
  useIsomorphicLayoutEffect(() => {
    previous.current = new Map(rows.map((row) => [row.id, row.parent]))
  }, [rows])
  useIsomorphicLayoutEffect(() => {
    if (!disabled && (ownsFocus.current || focusRequested.current)) {
      if (isWeb) controlRef.current?.focus()
      else if (nativeTarget) focusNative()
    }
    focusRequested.current = false
  }, [active.id, nativeTarget, disabled])
  function focus(index: number) {
    ownsFocus.current = true
    field.onFocus()
    if (active.index !== index) active.activate(index)
  }
  function blur() {
    ownsFocus.current = false
    queueMicrotask(() => {
      if (!ownsFocus.current) field.onBlur()
    })
  }
  const content = list.rows.map(({ index, gap, onLayout }) => {
    const row = rows[index]
    const current = active.index === index
    const selected = selectedIds.has(row.id)
    const locked = disabled || !!row.disabled
    const branch = row.expanded !== undefined
    const indent = Math.min((row.depth - 1) * 18, (width || 320) / 3)
    const rowId = testID && testID + '-item-' + row.id
    const toggleName = formatControlMessage(row.expanded ? collapse : expand, {
      label: row.label,
    })
    const depth = formatControlMessage(level, { depth: numbers.format(row.depth) })
    const symbol = row.expanded ? 'down' : rtl ? 'left' : 'right'
    const toggle = branch && (
      <Button
        variant="plain"
        icon={<ControlSymbol name={symbol} size={iconSize} />}
        iconSize={iconSize}
        native={system}
        tabIndex={-1}
        width={disclosureWidth}
        minHeight={48}
        paddingHorizontal={8}
        disabled={locked}
        testID={testID && testID + '-toggle-' + row.id}
        aria-label={toggleName}
        aria-expanded={row.expanded}
        onPress={(e) => {
          e.stopPropagation?.()
          active.activate(index)
          disclose(row)
        }}
      />
    )
    const details = row.expanded && (row.error || row.loading) && (
      <View
        paddingHorizontal={12}
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
      >
        <Text color="color" {...typography.text}>
          {row.error || busy}
        </Text>
        {row.error && props.onRetry && (
          <Button
            native={system}
            tabIndex={-1}
            disabled={locked}
            testID={testID && testID + '-retry-' + row.id}
            onPress={(e) => {
              e.stopPropagation?.()
              props.onRetry?.(row.id)
            }}
          >
            {formatControlMessage(retry, { label: row.label })}
          </Button>
        )}
      </View>
    )
    const body = (
      <View
        flexDirection="row"
        alignItems="center"
        opacity={locked && (!system || isWeb) ? 0.5 : 1}
        borderRadius={system ? 2 : 8}
        backgroundColor={selected && (!system || isWeb) ? 'color/10' : 'transparent'}
        minHeight={48}
      >
        <View width={disclosureWidth} flexShrink={0} alignItems="center">
          {toggle}
        </View>
        {system && !isWeb ? (
          <ListItem
            native
            title={row.label}
            dir={direction}
            flex={1}
            disabled={locked}
            accessibilityLabel={row.label + ', ' + depth}
            checked={selected}
            accessory={trailingCheck ? 'none' : undefined}
            testID={rowId}
            ref={current ? setNativeTarget : undefined}
            onFocus={() => focus(index)}
            onBlur={blur}
            onPress={() => {
              active.activate(index)
              select(row)
            }}
          />
        ) : (
          <View
            flexDirection="row"
            alignItems="center"
            paddingVertical={8}
            paddingHorizontal={8}
            flex={1}
            minHeight={48}
            {...(!isWeb && {
              ref: current ? setNativeTarget : undefined,
              testID: rowId,
              accessible: true,
              accessibilityRole: multiple ? ('checkbox' as const) : ('button' as const),
              accessibilityLabel: row.label + ', ' + depth,
              accessibilityState: {
                disabled: locked,
                selected,
                checked: multiple ? selected : undefined,
              },
              onFocus: () => focus(index),
              onBlur: blur,
              onPress: () => {
                active.activate(index)
                select(row)
              },
            })}
          >
            <Text {...typography.text} color="color" flex={1}>
              {row.label}
            </Text>
            {selected && <ControlSymbol name="check" size={iconSize} />}
          </View>
        )}
        {trailingCheck && selected && (
          <View
            aria-hidden
            accessible={false}
            pointerEvents="none"
            paddingHorizontal={12}
          >
            <ControlSymbol name="check" size={iconSize} />
          </View>
        )}
      </View>
    )
    return (
      <Fragment key={row.id}>
        {gap > 0 && <View height={gap} aria-hidden />}
        <View onLayout={onLayout} paddingStart={indent}>
          {isWeb ? (
            <div
              role="treeitem"
              aria-label={row.label}
              aria-level={row.depth}
              aria-posinset={row.position}
              aria-setsize={row.size}
              aria-expanded={row.expanded}
              aria-selected={selected}
              aria-disabled={locked || undefined}
              aria-busy={!!row.loading}
              tabIndex={current && !locked ? 0 : -1}
              data-testid={rowId}
              style={{
                borderRadius: 8,
                outlineOffset: -2,
                cursor: locked ? 'default' : 'pointer',
              }}
              ref={(node) => {
                if (current) controlRef.current = node
              }}
              onFocus={() => focus(index)}
              onBlur={blur}
              onClick={(e) => {
                if (!locked) {
                  e.currentTarget.focus()
                  select(row)
                }
              }}
              onKeyDown={(e) => {
                if (
                  !e.altKey &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.nativeEvent.isComposing &&
                  handleKey(e.key)
                )
                  e.preventDefault()
              }}
            >
              {body}
              {details}
            </div>
          ) : (
            <>
              {body}
              {details}
            </>
          )}
        </View>
      </Fragment>
    )
  })
  useIsomorphicLayoutEffect(() => {
    if (!isWeb) controlRef.current = nativeTarget
  }, [nativeTarget, controlRef])
  const children = (
    <>
      {content}
      {list.tail > 0 && <View height={list.tail} aria-hidden />}
    </>
  )
  const tree = isWeb ? (
    <div
      {...groupProps}
      role="tree"
      aria-multiselectable={!!multiple}
      aria-required={props.required}
      aria-disabled={disabled || undefined}
      aria-busy={!!loading}
      data-testid={testID}
    >
      {children}
    </div>
  ) : (
    <View
      testID={testID}
      accessibilityLabel={label}
      accessibilityHint={groupProps.accessibilityHint}
    >
      {children}
    </View>
  )
  return (
    <FieldBoundary>
      <View
        style={props.style}
        direction={direction}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <ScrollView {...list.scrollProps} nestedScrollEnabled>
          {tree}
        </ScrollView>
        {message && (
          <Text color="color" {...typography.text}>
            {message}
          </Text>
        )}
        {rows.length > 50 && (
          <View flexDirection="row" flexWrap="wrap" gap={8}>
            <Button
              native={system}
              disabled={disabled || active.index <= 0}
              onPress={() => {
                focusRequested.current = true
                active.chunk(-1)
              }}
            >
              {before}
            </Button>
            <Button
              native={system}
              disabled={disabled || active.index >= rows.length - 1}
              onPress={() => {
                focusRequested.current = true
                active.chunk(1)
              }}
            >
              {after}
            </Button>
          </View>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
