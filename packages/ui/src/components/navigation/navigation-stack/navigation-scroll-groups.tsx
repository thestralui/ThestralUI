import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ComponentRef,
  type ReactNode,
} from 'react'
import { View } from './navigation-primitives'

import {
  measurePane,
  measureGroup,
  type ScrollMeasure,
} from '../../../runtime/ports/navigation'
import { rowOffsets, groupAdjustment, type RowVisibility } from './navigation-stack.model'
type Group = RowVisibility & { view: ScrollMeasure }
export type ScrollGroups = Set<Group>

export const NavigationScrollGroups = createContext<ScrollGroups | null>(null)

/** Keep a fitting action or a minimum preview of a tall card together at a scroll edge. */
export function NavigationScrollGroup({
  children,
  minimumVisibleHeight,
  preserveOnExpand,
  clearance = 0,
}: {
  children: ReactNode
  /** Use 'full' to keep a wrapping action whole at either edge, including on exit. */
  minimumVisibleHeight?: Group['minimumVisibleHeight']
  /** Keep this visible row in view when a reader dismisses a pinned accessory. */
  preserveOnExpand?: boolean
  clearance?: number
}) {
  const groups = useContext(NavigationScrollGroups)
  const ref = useRef<ComponentRef<typeof View>>(null)
  useLayoutEffect(() => {
    const view = ref.current
    if (!groups || !view || minimumVisibleHeight === 0) return
    const group = { view, minimumVisibleHeight, preserveOnExpand, clearance }
    groups.add(group)
    return () => {
      groups.delete(group)
    }
  }, [groups, minimumVisibleHeight, preserveOnExpand, clearance])
  if (!groups) return <>{children}</>
  // Fabric measures the shadow node even when the native view is flattened.
  // Forcing a ViewGroup here clips the reader bounds of a full-width rail
  // to the narrower text column, even when the rail draws past its margins.
  return <View ref={ref}>{children}</View>
}

// Defer each read until the model needs the row. An unsupported row ends
// the scan before any remaining recycled views have to cross the native bridge.
function* measuredGroups(groups: ScrollGroups) {
  for (const { view, ...visibility } of groups) {
    yield {
      ...visibility,
      get frame() {
        return measureGroup(view)
      },
    }
  }
}

export function scrollRowOffsets(
  host: ScrollMeasure,
  groups: ScrollGroups,
  offset: number
) {
  const pane = measurePane(host)
  return pane && rowOffsets(pane, measuredGroups(groups), offset)
}

export function scrollGroupAdjustment(
  host: ScrollMeasure,
  groups: ScrollGroups,
  direction: boolean | 'expand',
  offset: number
) {
  const pane = measurePane(host)
  return pane ? groupAdjustment(pane, measuredGroups(groups), direction, offset) : 0
}
