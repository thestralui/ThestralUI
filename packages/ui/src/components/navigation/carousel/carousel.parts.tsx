'use client'

import { Fragment, useMemo, useRef, useState } from 'react'
import type { SnapSession } from '@thestralui/contracts/rendering/snap'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { connectSnap } from '../../../runtime/ports/snap'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ScrollView } from '../../layout/scroll-view/scroll-view.parts'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import { PageIndicator as DrawnIndicator } from '../page-indicator/drawn-indicator'
import { pageRange } from '../page-indicator/page-indicator.model'
import { PageIndicator } from '../page-indicator/page-indicator.parts'
import { mountedPages, pages } from './carousel.model'
import type { CarouselProps } from './carousel.types'

export function Carousel<T>(props: CarouselProps<T>) {
  const {
    items,
    getKey,
    getLabel,
    renderItem,
    page,
    disabled,
    error,
    loading,
    label,
    testID,
  } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const entries = useMemo(() => pages(items, getKey), [items, getKey])
  const count = entries.length
  const inactive = !!error || !!loading || !count
  const locked = !!disabled || inactive || count < 2
  const owner = useMemo(() => (page === undefined ? undefined : { index: page }), [page])
  const [selected, request] = useControllableState({
    prop: owner,
    defaultProp: { index: props.defaultPage ?? 0 },
    preventUpdate: locked,
    onChange: (next) => props.onPageChange?.(next.index),
    notifyOnEdit: true,
  })
  const [anchor, setAnchor] = useState<{ key: string; index: number }>()
  const last = page === undefined ? anchor : undefined
  const found = last ? entries.findIndex((entry) => entry.key === last.key) : -1
  const { index } = pageRange(count, found >= 0 ? found : (last?.index ?? selected.index))
  const current = entries[index]
  if (
    page === undefined &&
    current &&
    !inactive &&
    (anchor?.key !== current.key || anchor.index !== index)
  ) {
    setAnchor({ key: current.key, index })
  }
  const [focused, setFocused] = useState<string>()
  const [width, measure] = useState(0)
  const viewport = useRef<ScrollView>(null)
  const session = useRef<SnapSession | null>(null)
  const pending = useRef<number | undefined>(undefined)
  const [revision, reconcile] = useState(0)
  const change = useEvent((next: number) => {
    if (locked || next < 0 || next >= count || next === index || pending.current === next)
      return
    pending.current = next
    if (page === undefined) setAnchor({ key: entries[next].key, index: next })
    request({ index: next })
    reconcile((n) => n + 1)
  })
  const settle = useEvent((offset: number) => {
    const next = pageRange(count, Math.round(offset / width)).index
    if (next === index || locked) session.current?.moveTo(index * width)
    else change(next)
  })
  useIsomorphicLayoutEffect(() => {
    if (!viewport.current || !width || inactive) return
    const connection = connectSnap(viewport.current, () => {}, settle, {
      horizontal: true,
      direction,
      range: () => (count - 1) * width,
    })
    session.current = connection
    return () => {
      connection.dispose()
      session.current = null
    }
  }, [width, count, direction, inactive, settle])
  useIsomorphicLayoutEffect(() => {
    session.current?.moveTo(index * width)
    if (pending.current === index && !isWeb && !system) performHaptic('selection')
    pending.current = undefined
  }, [width, count, index, current?.key, direction, inactive, disabled, revision, system])

  const format = numberFormat({ useGrouping: false }, props.locale ?? pageLanguage?.())
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const busy = useLeafMessage('kit.loading', 'Loading')
  const words = '{label}, {index} of {total}'
  const caption = useLeafMessage(
    'carousel.page',
    direction === 'rtl' ? '\u2066' + words + '\u2069' : words,
    {
      label: current ? '\u2068' + getLabel(current.item, index) + '\u2069' : '',
      index: format.format(index + 1),
      total: format.format(count),
    }
  )
  const message = error || (loading ? busy : !count ? empty : caption)
  const status = useStatus(message)
  const typography = useControlTypography('body')
  const indices = mountedPages(
    index,
    count,
    entries.findIndex((entry) => entry.key === focused)
  )
  const indicator = {
    count,
    page: index,
    onPageChange: change,
    direction,
    accessibilityLabel: label,
    valueText: caption,
    testID: testID && testID + '-indicator',
  }
  function arrow(step: -1 | 1) {
    if (!isWeb || count < 2) return null
    const back = step < 0
    const blocked = disabled || (back ? index === 0 : index === count - 1)
    return (
      <Button
        circular
        variant="soft"
        flexShrink={0}
        disabled={blocked}
        aria-label={back ? previous : next}
        testID={testID && testID + (back ? '-previous' : '-next')}
        onPress={() => change(index + step)}
        icon={
          <ControlSymbol
            name={back !== (direction === 'rtl') ? 'left' : 'right'}
            color={blocked ? 'placeholder-color' : 'color'}
          />
        }
      />
    )
  }
  return (
    <View
      direction={direction}
      style={props.style}
      role="region"
      aria-label={label}
      aria-busy={!error && !!loading}
      testID={testID}
      minWidth={0}
    >
      {inactive ? (
        <Text
          color="color"
          {...typography.text}
          textAlign="center"
          testID={testID && testID + '-caption'}
        >
          {message}
        </Text>
      ) : (
        <View flexDirection="row" alignItems="center" gap={8} minWidth={0}>
          {arrow(-1)}
          <ScrollView
            ref={viewport}
            horizontal
            pagingEnabled
            direction={direction}
            contentContainerStyle={{ alignItems: 'flex-start', direction }}
            scrollEnabled={!locked}
            showsHorizontalScrollIndicator={false}
            testID={testID && testID + '-viewport'}
            scrollEventThrottle={16}
            flexGrow={0}
            flexShrink={1}
            minWidth={0}
            width="100%"
            onLayout={(event) => measure(event.nativeEvent.layout.width)}
            tabIndex={locked ? -1 : 0}
            aria-label={label}
            {...(isWeb
              ? {
                  onKeyDown: (event) => {
                    if (
                      event.target !== event.currentTarget ||
                      locked ||
                      event.defaultPrevented
                    )
                      return
                    const step = direction === 'rtl' ? -1 : 1
                    const target = {
                      ArrowLeft: index - step,
                      ArrowRight: index + step,
                      Home: 0,
                      End: count - 1,
                    }[event.key]
                    if (target === undefined) return
                    event.preventDefault()
                    change(target)
                  },
                }
              : {
                  onScrollBeginDrag: () => session.current?.onScrollBeginDrag?.(),
                  onScroll: (event) => session.current?.onScroll?.(event),
                  onScrollEndDrag: (event) => session.current?.onScrollEndDrag?.(event),
                  onMomentumScrollEnd: (event) =>
                    session.current?.onMomentumScrollEnd?.(event),
                })}
          >
            {indices.map((i, place) => {
              const { item, key } = entries[i]
              const gap = i - (indices[place - 1] ?? -1) - 1
              const hidden = i !== index
              return (
                <Fragment key={key}>
                  {gap > 0 && <View width={gap * width} flexShrink={0} />}
                  <View
                    display={hidden && !width ? 'none' : 'flex'}
                    width={width || '100%'}
                    flexShrink={0}
                    height={hidden ? 0 : 'auto'}
                    overflow="visible"
                    role="group"
                    aria-label={getLabel(item, i)}
                    aria-hidden={hidden}
                    accessibilityElementsHidden={hidden}
                    importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
                    pointerEvents={hidden ? 'none' : 'auto'}
                    {...(isWeb && { inert: hidden })}
                    onFocusCapture={() => setFocused(key)}
                    onBlurCapture={() =>
                      setFocused((old) => (old === key ? undefined : old))
                    }
                  >
                    {renderItem(item, i)}
                  </View>
                </Fragment>
              )
            })}
            <View
              width={(count - 1 - indices[indices.length - 1]) * width}
              flexShrink={0}
            />
          </ScrollView>
          {arrow(1)}
        </View>
      )}
      {!locked && props.showIndicator !== false && (
        <View alignItems="center">
          {system && !isWeb ? (
            <PageIndicator {...indicator} />
          ) : (
            <SameStyle>
              <DrawnIndicator {...indicator} compact />
            </SameStyle>
          )}
        </View>
      )}
      {status}
    </View>
  )
}
