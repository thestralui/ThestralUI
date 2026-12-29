import {
  useAdaptContext,
  useAdaptTargetScope,
} from '../../../behaviors/layering/adapt/Adapt'
import { isIos } from '../../../runtime/environment'

/**
 * True when an iOS Select adapts its options into this sheet. Private to the
 * sheet implementation, so the public open state keeps its reviewed shape.
 */
export const useSheetListboxTarget =
  process.env.THESTRALUI_TARGET === 'native' && isIos ? useIOSListboxTarget : () => false

function useIOSListboxTarget(): boolean {
  const scope = useAdaptTargetScope()
  const context = useAdaptContext(scope ?? undefined)
  return (
    context.active &&
    scope === context.scopeName &&
    Boolean(context.open !== undefined || context.onOpenChange) &&
    (context.state as { role?: string } | undefined)?.role === 'listbox'
  )
}
