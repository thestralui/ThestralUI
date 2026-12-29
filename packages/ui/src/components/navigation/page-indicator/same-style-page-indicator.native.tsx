import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PixelRatio, type LayoutRectangle } from '../../../styling/ports/native-host'
import { isAndroid } from '../../../runtime/environment'
import { View } from '../../../styling/types/native-view'
import { type GestureReponderEvent } from '../../../styling/types/types'
import { optionalNativeView } from '../../../runtime/ports/optional-view'
import { DrawnPageIndicator } from './drawn-page-indicator'
import {
  pageCellWidth,
  pageRange,
  pillMarkers,
  pillSlot,
  type PageIndicatorProps,
} from './page-indicator.types'
import { minimumNestedControlSize } from '../../overlays/presentation/presentation-metrics'

function loadPageControl() {
  const material = isAndroid
    ? getNativeCapabilities().modules.ThestralMaterial
    : undefined
  const MaterialPageControl = optionalNativeView(
    material,
    'ThestralMaterial',
    'MaterialPageControl'
  )
  const density = MaterialPageControl ? PixelRatio.get() : 1
  return {
    MaterialPageControl,
    pageSelectionRevisions: material?.pageSelectionRevisions,
    // Two half-pixel insets leave the Android host with an odd width around an even-width row of dots.
    compactInset: Math.ceil(4 * density) / density,
    target: minimumNestedControlSize(density),
  }
}

let pageControl: ReturnType<typeof loadPageControl> | undefined
function getPageControl() {
  return (pageControl ??= loadPageControl())
}

export function TouchPageIndicator(props: PageIndicatorProps) {
  const { MaterialPageControl, pageSelectionRevisions, compactInset, target } =
    getPageControl()
  const { start, visible, index, total } = pageRange(props.count, props.page)
  const frame = useRef<LayoutRectangle | null>(null)
  const pill = isAndroid && props.compact && props.androidActiveShape === 'pill'
  // Mirroring a track invalidates physical coordinates, but keeps a
  // pending logical reader step valid as long as the range is unchanged.
  const range = useMemo(() => ({ total }), [total])
  const track = useMemo(
    () => ({ range, direction: props.direction, pill }),
    [range, props.direction, pill]
  )
  const drag = useRef<{
    identifier: GestureReponderEvent['nativeEvent']['identifier']
    start: number
    last: number
    origin?: number
    track: typeof track
    marks?: number[]
  } | null>(null)
  const latest = useRef(0)
  const [acknowledged, acknowledge] = useState(0)
  const committed = useRef<{
    track: typeof track
    index: number
    change: PageIndicatorProps['onPageChange']
  } | null>(null)
  // A range can shrink and grow again while an adjustment is queued.
  // Fabric resolves the latest listener by native view ID, so replace the
  // event target on a count change. A page or direction update keeps it.
  useLayoutEffect(() => {
    if (!isAndroid) return
    if (committed.current?.track !== track) drag.current = null
    committed.current = { track, index, change: props.onPageChange }
  }, [track, index, props.onPageChange])
  useLayoutEffect(
    () => () => {
      committed.current = null
      drag.current = null
    },
    []
  )
  function cancel() {
    drag.current = null
  }
  function adjust(page: number, revision?: number) {
    const active = committed.current
    if (active?.track.range !== range) return
    if (revision !== undefined) {
      if (!Number.isSafeInteger(revision) || revision <= latest.current) return
      latest.current = revision
      acknowledge(revision)
    } else if (page === active.index || active.index !== index) {
      return
    }
    // A rapid reversal can return to the last rendered index. Once a reader
    // takes control, a late move from the previous finger must not undo it.
    if (Number.isInteger(page) && page >= 0 && page < total) {
      cancel()
      active.change(page)
    }
  }
  function interrupted(
    scrub: NonNullable<typeof drag.current>,
    { nativeEvent }: GestureReponderEvent
  ) {
    return (
      nativeEvent.touches?.length > 1 ||
      (isAndroid && nativeEvent.identifier !== scrub.identifier)
    )
  }
  function select(event: GestureReponderEvent) {
    const { nativeEvent } = event
    const scrub = drag.current
    if (!scrub || scrub.track !== track) return
    const width = frame.current?.width ?? 0
    const x =
      scrub.origin === undefined
        ? nativeEvent.locationX
        : nativeEvent.pageX - scrub.origin
    if (
      interrupted(scrub, event) ||
      !Number.isFinite(x) ||
      !Number.isFinite(width) ||
      width <= 0
    )
      return cancel()
    const offset = x - (width - visible * pageCellWidth) / 2
    const cell = Math.max(0, Math.min(visible - 1, Math.floor(offset / pageCellWidth)))
    const rtl = props.direction === 'rtl'
    const slot = scrub.marks
      ? pillSlot(scrub.marks, rtl ? width - x : x, width)
      : rtl
        ? visible - 1 - cell
        : cell
    const page = scrub.start + slot
    if (page !== scrub.last) {
      scrub.last = page
      if (isAndroid) committed.current?.change(page)
      else props.onPageChange(page)
    }
  }
  const dots = (
    <View
      pointerEvents="none"
      importantForAccessibility={MaterialPageControl ? 'no-hide-descendants' : undefined}
    >
      <DrawnPageIndicator
        key={isAndroid && !MaterialPageControl ? total : undefined}
        {...props}
        onPageChange={isAndroid ? adjust : props.onPageChange}
        decorative={!!MaterialPageControl}
        testID={MaterialPageControl ? undefined : props.testID}
      />
    </View>
  )
  return (
    <View
      collapsable={false}
      onLayout={({ nativeEvent }) => {
        const next = nativeEvent.layout
        const previous = frame.current
        if (
          previous?.width !== next.width ||
          (isAndroid &&
            (previous.x !== next.x ||
              previous.y !== next.y ||
              previous.height !== next.height))
        )
          cancel()
        frame.current = next
      }}
      onTouchStart={({ nativeEvent }) => {
        if (nativeEvent.touches?.length > 1) cancel()
      }}
      onResponderStart={
        isAndroid
          ? (event) => {
              // The second contact can be outside this view's touch subtree.
              if (drag.current && interrupted(drag.current, event)) cancel()
            }
          : undefined
      }
      onStartShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        // Use the geometry at touch down even if a controlled update moves
        // the pill beneath a stationary finger during this gesture.
        if (isAndroid && committed.current?.track !== track) return
        const { identifier, pageX, locationX } = event.nativeEvent
        drag.current = {
          identifier,
          start,
          last: index,
          track,
          // Android recomputes locationX against the view under the finger
          // during a move, even when the original track keeps the responder.
          origin: isAndroid && Number.isFinite(pageX) ? pageX - locationX : undefined,
          marks: pill ? pillMarkers(visible, index - start) : undefined,
        }
        select(event)
      }}
      onResponderMove={select}
      onResponderRelease={cancel}
      onResponderTerminate={cancel}
    >
      {MaterialPageControl ? (
        <MaterialPageControl
          key={total}
          testID={props.testID}
          style={{
            minHeight: target,
            minWidth: target,
            // Leave the compact track's outer marks clear of the inward
            // reader outline. Scrubbing still uses centered 16 dp cells.
            paddingHorizontal: props.compact ? compactInset : 0,
            justifyContent: 'center',
            alignItems: 'center',
          }}
          accessible
          importantForAccessibility="yes"
          accessibilityRole="adjustable"
          accessibilityLabel={props.accessibilityLabel}
          accessibilityValue={{
            min: 1,
            max: total,
            now: index + 1,
            text: props.valueText,
          }}
          page={index}
          count={total}
          selectionRevision={pageSelectionRevisions ? acknowledged : undefined}
          onPageChange={({
            nativeEvent: { page, revision },
          }: {
            nativeEvent: { page: number; revision?: number }
          }) => adjust(page, revision)}
        >
          {dots}
        </MaterialPageControl>
      ) : (
        dots
      )}
    </View>
  )
}
