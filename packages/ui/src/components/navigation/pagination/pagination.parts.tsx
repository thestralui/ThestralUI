'use client'

import { formatControlMessage } from '@thestralui/core/messages'
import { useMemo, useRef, useState, type ComponentRef, type HTMLAttributes } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { useControlFocus } from '../../forms/field/use-control-focus'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { nativeControlTarget } from '../../native-control-target'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { pageWindow } from './pagination.model'
import type { PaginationProps } from './pagination.types'

function PageAction({
  children,
  href,
  activate,
  ...attrs
}: HTMLAttributes<ComponentRef<'button'> | ComponentRef<'a'>> & {
  href?: string
  activate: () => void
  ref?: (node: { focus(): void } | null) => void
}) {
  const selected = attrs['aria-current'] === 'page'
  if (href !== undefined)
    return (
      <a
        {...attrs}
        href={href}
        onClick={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          )
            return
          if (selected) event.preventDefault()
          else activate()
        }}
      >
        {children}
      </a>
    )
  return (
    <button
      {...attrs}
      type="button"
      disabled={!!attrs['aria-disabled'] && !selected}
      onClick={activate}
    >
      {children}
    </button>
  )
}

export function Pagination(props: PaginationProps) {
  const { pageCount, visiblePages, disabled, getHref, testID, label } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const rtl = direction === 'rtl'
  const typography = useControlTypography()
  const large = useAccessibleLayout()
  const iconSize = large ? 28 : Math.max(18, typography.token.size)
  const [width, setWidth] = useState(0)
  const [page, request] = useControllableState({
    prop: props.page,
    defaultProp: props.defaultPage ?? 0,
    preventUpdate: disabled,
    notifyOnEdit: true,
    onChange: props.onPageChange,
  })
  const pending = useRef<number | undefined>(undefined)
  useIsomorphicLayoutEffect(() => {
    if (pending.current === page && !isWeb && !system) performHaptic('selection')
    pending.current = undefined
  }, [page, system])

  const { total, index, pages } = pageWindow(pageCount, page, visiblePages)
  const locale = props.locale ?? pageLanguage?.()
  const numbers = useMemo(() => numberFormat({ useGrouping: false }, locale), [locale])
  const previous = useLeafMessage('page.previous', 'Previous page')
  const next = useLeafMessage('page.next', 'Next page')
  const go = useLeafMessage('page.go', 'Go to page {page}')
  const current = useLeafMessage('page.current', 'Page {page} of {total}', {
    page: numbers.format(index + 1),
    total: numbers.format(total),
  })
  const target = Math.max(nativeControlTarget.minimum, 40)
  const preferred = pages.reduce<number>(
    (sum, p) =>
      sum +
      4 +
      (typeof p === 'number'
        ? Math.max(
            target,
            numbers.format(p + 1).length * typography.token.size * 0.75 + 20
          )
        : 20),
    2 * (target + 4)
  )
  const compact = large || (width > 0 && width < preferred)

  const focused = useRef<number | null>(null)
  const currentNode = useRef<{ focus(): void } | null>(null)
  const currentFocus = useControlFocus(currentNode)
  const trackCurrent = (node: { focus(): void } | null) => {
    currentNode.current = node
  }
  useIsomorphicLayoutEffect(() => {
    if (focused.current === null) return
    if (total < 2 || disabled) focused.current = null
    else if (compact || !pages.includes(focused.current)) {
      focused.current = null
      currentFocus.current?.focus()
    }
  }, [pages, compact, total, disabled, currentFocus])
  if (total < 2) return null

  function item(to: number, key: number | string, text: string, name: string) {
    const selected = to === index
    const icon =
      typeof key === 'number'
        ? undefined
        : (key === 'previous') !== rtl
          ? 'left'
          : 'right'
    const locked = disabled || selected || to < 0 || to >= total
    const focusProps =
      typeof key === 'number'
        ? {
            ref: selected ? trackCurrent : undefined,
            onFocus: () => {
              focused.current = key
            },
            onBlur: () => {
              if (focused.current === key) focused.current = null
            },
          }
        : undefined
    const id = testID && testID + '-' + key
    const activate = () => {
      if (locked || pending.current === to) return
      pending.current = to
      request(to)
      queueMicrotask(() => {
        if (pending.current === to) pending.current = undefined
      })
    }
    if (isWeb) {
      const content = icon ? <ControlSymbol name={icon} size={iconSize} /> : text
      const attrs = {
        ...focusProps,
        'aria-label': name,
        'aria-current': selected ? ('page' as const) : undefined,
        'aria-disabled': locked || undefined,
        'data-testid': id,
        style: {
          display: 'inline-flex',
          justifyContent: 'center',
          alignItems: 'center',
          minWidth: target,
          minHeight: target,
          padding: '0 8px',
          boxSizing: 'border-box' as const,
          borderRadius: system ? 4 : 10,
          fontSize: typography.token.size,
          fontWeight: selected ? 700 : 500,
          cursor: locked ? 'default' : 'pointer',
          opacity: locked && !selected ? 0.5 : 1,
          color: selected ? 'HighlightText' : 'inherit',
          background: selected ? 'Highlight' : 'transparent',
          border: system ? '1px solid currentColor' : '1px solid transparent',
          textDecoration: 'none',
          outlineOffset: 2,
        },
      }
      return (
        <PageAction
          key={key}
          {...attrs}
          href={getHref && !disabled && to >= 0 && to < total ? getHref(to) : undefined}
          activate={activate}
        >
          {content}
        </PageAction>
      )
    }
    return (
      <Button
        key={key}
        {...focusProps}
        native={system}
        icon={icon}
        iconSize={iconSize}
        minWidth={target}
        minHeight={target}
        paddingHorizontal={8}
        variant={selected ? 'filled' : 'plain'}
        {...(!system && { borderWidth: 0 })}
        testID={id}
        accessibilityLabel={name}
        accessibilityState={{ selected, disabled: !!locked }}
        disabled={locked}
        onPress={activate}
      >
        {icon ? undefined : text}
      </Button>
    )
  }

  return (
    <View
      render={isWeb ? 'nav' : undefined}
      aria-label={label}
      direction={direction}
      style={props.style}
      testID={testID}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      gap={compact ? 8 : 4}
    >
      {item(index - 1, 'previous', '', previous)}
      {compact ? (
        <Text
          {...typography.text}
          ref={trackCurrent}
          tabIndex={-1}
          color="color"
          textAlign="center"
          flexShrink={1}
          aria-current="page"
          testID={testID && testID + '-current'}
        >
          {current}
        </Text>
      ) : (
        pages.map((p) => {
          if (typeof p !== 'number')
            return <ControlSymbol key={p} name="more" size={iconSize} />
          const n = numbers.format(p + 1)
          return item(
            p,
            p,
            n,
            p === index ? current : formatControlMessage(go, { page: n })
          )
        })
      )}
      {item(index + 1, 'next', '', next)}
    </View>
  )
}
