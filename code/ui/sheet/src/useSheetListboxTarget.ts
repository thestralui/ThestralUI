import { useAdaptContext, useAdaptTargetScope } from '@thestralui/adapt'
import { isIos } from '@thestralui/constants'

/**
 * True when an iOS Select adapts its options into this sheet. Private to the
 * sheet implementation, so the public open state keeps its reviewed shape.
 */
export function useSheetListboxTarget(): boolean {
  const scope = useAdaptTargetScope()
  const context = useAdaptContext(scope ?? undefined)
  return (
    process.env.THESTRALUI_TARGET === 'native' &&
    isIos &&
    context.active &&
    scope === context.scopeName &&
    Boolean(context.open !== undefined || context.onOpenChange) &&
    (context.state as { role?: string } | undefined)?.role === 'listbox'
  )
}
