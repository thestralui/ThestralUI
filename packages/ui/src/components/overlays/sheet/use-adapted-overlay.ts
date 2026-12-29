import {
  useAdaptContext,
  useAdaptTargetScope,
} from '../../../behaviors/layering/adapt/Adapt'
import type { ThestralUIChangeEventDetails } from '../../../styling/eventDetails'
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types'
import { Children, isValidElement, type ReactNode } from 'react'

type OverlayContent = {
  id?: string
  role?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  accessibilityLabel?: string
  trapFocus?: boolean
  enableRemoveScroll?: boolean
  alwaysDisable?: { 'remove-scroll'?: boolean }
  disableFocusScope?: boolean
  onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']
  onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'] | false
  onEscapeKeyDown?: (details: ThestralUIChangeEventDetails<'escape-key'>) => void
  onPointerDownOutside?: (details: ThestralUIChangeEventDetails<'outside-press'>) => void
  onFocusOutside?: (details: ThestralUIChangeEventDetails<'focus-out'>) => void
  onInteractOutside?: (
    details: ThestralUIChangeEventDetails<'outside-press' | 'focus-out'>
  ) => void
}

type Overlay = {
  panel: unknown
  children: ReactNode
  labelledBy?: string
  describedBy?: string
}

function findContent(children: ReactNode, panel: unknown): OverlayContent | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<OverlayContent & { children?: ReactNode }>(child)) continue
    if (child.type === panel) return child.props
    if (typeof child.props.children === 'function') continue
    const nested = findContent(child.props.children, panel)
    if (nested) return nested
  }
}

// The Sheet owns the accessible window. Read the source Content's contract
// before the first layout, including when the element is nested in a Portal.
export function useAdaptedOverlay() {
  const scope = useAdaptTargetScope()
  const adapt = useAdaptContext(scope ?? undefined)
  if (!adapt.active || scope !== adapt.scopeName) return
  const state = adapt.state as
    | { overlay?: Overlay; enableRemoveScroll?: boolean }
    | undefined
  const overlay = state?.overlay
  if (!overlay) {
    // Select adapts its option list directly, without a Content panel.
    if (state?.enableRemoveScroll != null) {
      return { enableRemoveScroll: state.enableRemoveScroll } as OverlayContent
    }
    return
  }
  const content = findContent(overlay.children, overlay.panel)
  return {
    ...content,
    'aria-labelledby': content?.['aria-labelledby'] ?? overlay.labelledBy,
    'aria-describedby': content?.['aria-describedby'] ?? overlay.describedBy,
  }
}
