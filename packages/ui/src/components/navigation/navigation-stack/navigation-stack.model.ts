// The router consumes plain platform styles before a styled provider mounts.
// Keep its chrome on a shared four-point grid, in logical display points.
const unit = 4
export const navSpace = {
  pixel: unit / 4,
  half: unit / 2,
  one: unit,
  oneAndHalf: unit * 1.5,
  two: unit * 2,
  twoAndHalf: unit * 2.5,
  three: unit * 3,
  four: unit * 4,
  five: unit * 5,
  six: unit * 6,
  seven: unit * 7,
  portrait: unit * 8,
  disclosureGap: unit * 0.75,
  badgeInset: unit * 1.25,
  fieldInset: unit * 4.5,
  sidebarHeadingAfter: unit * 5.5,
} as const

export function halfExtent(extent: number) {
  return extent / 2
}

export const navRadius = {
  key: unit,
  small: unit * 2,
  field: unit * 2.25,
  badge: unit * 2.5,
  row: unit * 3,
  menu: unit * 4,
  action: unit * 6,
  capsule: unit * 6.5,
} as const

type Bounds = { top: number; height: number; left?: number; width?: number }
type ScrollPane = Bounds & { readonly scrollTop?: number }
export type RowVisibility = {
  minimumVisibleHeight?: number | 'full'
  preserveOnExpand?: boolean
  clearance: number
}
type MeasuredGroup = RowVisibility & { frame?: Bounds }

// Give Android the legal row edges while the finger is still down. A
// correction started at momentum end otherwise adds another full animation
// to a fling that stopped just short of a row. Each row has two ranges
// where a viewport boundary would run through it. Merge overlapping ranges
// so meeting one edge cannot clip a row at the opposite edge.
export function rowOffsets(
  pane: ScrollPane,
  groups: Iterable<MeasuredGroup>,
  offset: number
) {
  const origin = (pane.scrollTop ?? offset) - pane.top
  const ranges: { start: number; end: number }[] = []
  for (const row of groups) {
    // Tall previews and mixed feeds use the usual correction at rest.
    if (typeof row.minimumVisibleHeight === 'number' || row.clearance) return
    const frame = row.frame
    if (!frame || frame.height <= 0 || frame.height > pane.height) return
    const start = origin + frame.top
    const end = start + frame.height
    ranges.push({ start, end }, { start: start - pane.height, end: end - pane.height })
  }
  ranges.sort((a, b) => a.start - b.start)
  const stops: number[] = []
  for (const { start, end } of ranges) {
    if (end <= 0) continue
    const last = stops.at(-1)
    if (last !== undefined && start < last) {
      stops[stops.length - 1] = Math.max(last, end)
    } else {
      if (start > 0 && start !== last) stops.push(start)
      stops.push(end)
    }
  }
  // Never force a fling to skip more than one viewport of content.
  if (
    !stops.length ||
    stops.some((stop, i) => i > 0 && stop - stops[i - 1] > pane.height)
  )
    return
  return stops
}

// Read the live Fabric rectangles once at rest. Recycled rails and the pinned
// return action can change size during a fling. Only move in the direction
// of travel so a finger can always scroll past adjacent groups.
export function groupAdjustment(
  pane: ScrollPane,
  groups: Iterable<MeasuredGroup>,
  direction: boolean | 'expand',
  offset: number
) {
  // Fabric measures the children at its last committed scroll offset.
  // The final Android event can already be ahead of that commit.
  const drift = (pane.scrollTop ?? offset) - offset
  const forward = direction !== false
  const ranges: ScrollRanges = []
  const reverse: ScrollRanges | undefined = direction === 'expand' ? [] : undefined
  let earliest = -pane.height
  let latest = pane.height
  for (const { frame, minimumVisibleHeight, clearance, preserveOnExpand } of groups) {
    if (!frame || frame.height <= 0) continue
    // Horizontal lists keep neighboring cells mounted outside the pane.
    // A wrapped title in one of those cells cannot dictate the page stop.
    if (
      frame.left != null &&
      frame.width != null &&
      pane.left != null &&
      pane.width != null &&
      (frame.left + frame.width <= pane.left || frame.left >= pane.left + pane.width)
    )
      continue
    const visible =
      typeof minimumVisibleHeight === 'number'
        ? Math.min(frame.height, minimumVisibleHeight)
        : frame.height
    if (visible <= 0 || visible > pane.height) continue
    const inset = Math.min(Math.max(0, clearance), pane.height - visible)
    const start = frame.top - pane.top + drift
    const end = start + frame.height
    const remaining = pane.height - start
    if (
      reverse &&
      preserveOnExpand &&
      end > 0 &&
      remaining > 0 &&
      frame.height <= pane.height
    ) {
      earliest = Math.max(earliest, end - pane.height)
      latest = Math.min(latest, start)
    }
    // Build the two possible corrections from the same Fabric snapshot.
    // During a physical swipe only the direction of travel is legal.
    addRanges(
      ranges,
      forward ? remaining : end,
      forward ? end : remaining,
      visible,
      inset,
      pane.height,
      minimumVisibleHeight != null
    )
    if (reverse)
      addRanges(
        reverse,
        end,
        remaining,
        visible,
        inset,
        pane.height,
        minimumVisibleHeight != null
      )
  }
  const travel = boundedTravel(ranges, pane.height)
  if (!reverse) return forward || !travel ? travel : -travel
  // A growing pane should complete the newly uncovered row, unless
  // doing so would lose the reader's context at the opposite edge.
  if (travel >= earliest && travel <= latest) return travel
  const back = -boundedTravel(reverse, pane.height)
  return back && back >= earliest && back <= latest ? back : 0
}

type ScrollRanges = { start: number; end: number }[]

function addRanges(
  ranges: ScrollRanges,
  overlap: number,
  remainder: number,
  visible: number,
  inset: number,
  height: number,
  protectExit: boolean
) {
  // Include rows just beyond the pane. Clearing a departing action can
  // bring part of the next heading across the opposite edge.
  if (overlap > -height && overlap < visible + inset) {
    ranges.push({ start: -overlap, end: visible + inset - overlap })
  }
  if (protectExit && remainder > 0 && remainder - visible < height) {
    ranges.push({ start: remainder - visible, end: remainder })
  }
}

function boundedTravel(ranges: ScrollRanges, height: number) {
  // Touching endpoints are legal. Stop before skipping a whole pane.
  ranges.sort((a, b) => a.start - b.start || a.end - b.end)
  let travel = 0
  for (const { start, end } of ranges) {
    if (start >= travel || end > height) break
    travel = Math.max(travel, end)
  }
  return travel
}
