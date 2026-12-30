import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostDiv = htmlTemplates.div.type

import type { WebRenderer, WebListProps } from './fast-list.types'
import { HorizontalRail } from './horizontal-rail'
import { createCellObserver, atScrollStart } from '../../../runtime/ports/rail'
import { useDirection } from '../../../hooks/use-direction'
import { useCallback, useRef } from 'react'
import {
  type FastListProps,
  TrailingSeparator,
  measureSupplement,
  useListDefaults,
  useListRenderer,
  useRowHeights,
} from './fast-list.shared'

const horizontalSupplementStyle = { flexShrink: 0 }

export function FastList<Item>(props: FastListProps<Item>) {
  const {
    dir,
    renderList,
    accessibilityLabel,
    style,
    indicatorStyle,
    scrollControls,
    onRefresh,
    refreshing,
    ItemSeparatorComponent: Separator,
    renderItem,
    ...list
  } = useListDefaults(props)
  const { List } = renderList as WebRenderer
  // Native scroll options have no DOM attributes.
  delete list.bounces
  delete list.accessibilityPageIndex
  delete list.autoHeightPageIndex
  delete list.accessibilityScrollMode
  delete list.selectedTabIndex
  delete list.selectedTabOffset
  delete list.loadingPlaceholder
  delete list.initialContentReady
  delete list.snapToInterval
  delete list.decelerationRate
  delete list.disableIntervalMomentum
  delete list.keyboardShouldPersistTaps
  delete list.contentInsetAdjustmentBehavior
  const direction = useDirection(dir)
  const autoHeight =
    props.horizontal === true &&
    (props.style?.height == null || props.style.height === 'auto')
  const { height, measure } = useRowHeights()
  const contentHeight = autoHeight ? height : undefined
  const observer = useRef<ReturnType<typeof createCellObserver>>(undefined)
  const observe = useCallback(
    (cell: React.ComponentRef<'div'> | null) => {
      if (!cell) return
      observer.current ??= createCellObserver(cell, measure)
      return observer.current?.(cell)
    },
    [measure]
  )
  const measureExtra = (element: React.ReactElement) => (
    <HostDiv ref={observe}>{element}</HostDiv>
  )
  // The recycler positions cells in physical coordinates. Give the item and
  // its trailing separator their own flex row in the list's reading direction.
  const renderHorizontalItem = useCallback(
    (info: Parameters<typeof renderItem>[0]) => (
      <HostDiv
        ref={autoHeight ? observe : undefined}
        dir={direction}
        style={{ display: 'flex', width: 'max-content' }}
      >
        {renderItem(info)}
        {Separator && (
          <TrailingSeparator
            renderList={renderList}
            component={Separator}
            item={info.item}
          />
        )}
      </HostDiv>
    ),
    [direction, renderItem, Separator, autoHeight, observe, renderList]
  )
  const renderer = useListRenderer(
    list.horizontal ? renderHorizontalItem : renderItem,
    list.extraData,
    list.getFixedItemSize
  )
  const start = useRef<React.Touch | undefined>(undefined)
  const canPull = !list.horizontal && !!onRefresh && !refreshing
  const scroller = (
    <List
      {...list}
      ListHeaderComponentStyle={list.horizontal ? horizontalSupplementStyle : undefined}
      ListFooterComponentStyle={list.horizontal ? horizontalSupplementStyle : undefined}
      ListHeaderComponent={
        autoHeight
          ? measureSupplement(list.ListHeaderComponent, measureExtra)
          : list.ListHeaderComponent
      }
      ListFooterComponent={
        autoHeight
          ? measureSupplement(list.ListFooterComponent, measureExtra)
          : list.ListFooterComponent
      }
      contentContainerStyle={
        list.horizontal
          ? {
              ...(contentHeight === undefined ? {} : { height: contentHeight }),
              overflowY:
                autoHeight || !list.showsVerticalScrollIndicator ? 'clip' : undefined,
            }
          : undefined
      }
      onLoad={list.onLoad as WebListProps<Item>['onLoad']}
      refScrollView={list.refScrollView as WebListProps<Item>['refScrollView']}
      key={list.horizontal ? direction : 'vertical'}
      {...renderer}
      ItemSeparatorComponent={list.horizontal ? undefined : Separator}
      recycleItems
      rtl={direction === 'rtl'}
      dir={direction}
      tabIndex={0}
      role={list.role ?? (accessibilityLabel ? 'region' : undefined)}
      aria-label={accessibilityLabel}
      aria-busy={refreshing}
      style={{
        flex: '1 1 auto',
        ...(contentHeight !== undefined ? { height: 'auto' } : {}),
        colorScheme:
          indicatorStyle === 'white'
            ? 'dark'
            : indicatorStyle === 'black'
              ? 'light'
              : 'normal',
        overscrollBehaviorY: canPull || refreshing ? 'contain' : undefined,
        ...style,
      }}
      onTouchStart={
        canPull
          ? (event) => {
              start.current =
                event.touches.length === 1 && atScrollStart(event.currentTarget)
                  ? event.touches[0]
                  : undefined
            }
          : undefined
      }
      onTouchCancel={() => {
        start.current = undefined
      }}
      onTouchEnd={(event) => {
        const first = start.current
        start.current = undefined
        const last = event.changedTouches[0]
        if (
          !canPull ||
          !first ||
          !last ||
          last.identifier !== first.identifier ||
          !atScrollStart(event.currentTarget)
        )
          return
        const dy = last.clientY - first.clientY
        if (dy >= 64 && dy > Math.abs(last.clientX - first.clientX)) onRefresh()
      }}
    />
  )
  return list.horizontal && scrollControls ? (
    <HorizontalRail direction={direction} controls={scrollControls}>
      {scroller}
    </HorizontalRail>
  ) : (
    scroller
  )
}
