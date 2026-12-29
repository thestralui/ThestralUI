import {
  triggerContains,
  restoreTriggerFocus,
} from '../../../runtime/ports/select-events'
import { useAdaptContext } from '../../../behaviors/layering/adapt/Adapt'
import { Dismissable } from '../../../behaviors/layering/Dismissable'
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope.native'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'

import { Portal } from '../../../behaviors/layering/Portal'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import { useContext } from 'react'
import {
  SelectZIndexContext,
  useSelectContext,
  useSelectItemParentContext,
} from './select.context'
import type { SelectContentProps } from './select.types'
import type { SelectOpenChangeDetails } from './select.types'

/* -------------------------------------------------------------------------------------------------
 * SelectContent
 * -----------------------------------------------------------------------------------------------*/

export const SelectContent = ({
  children,
  scope,
  onEscapeKeyDown,
  onPointerDownOutside,
  onFocusOutside,
  onInteractOutside,
  ...focusScopeProps
}: SelectContentProps) => {
  const context = useSelectContext(scope)
  const itemParentContext = useSelectItemParentContext(scope)
  const zIndex = useContext(SelectZIndexContext)
  const adaptContext = useAdaptContext(context.adaptScope)

  const contents = children

  if (itemParentContext.shouldRenderWebNative) {
    return <>{children}</>
  }

  if (adaptContext.active) {
    // content is published into the Sheet via SelectViewport's AdaptPortalContents;
    // keep it mounted through the sheet slide-out (adaptContext.targetFullyHidden),
    // otherwise the sheet body vanishes mid-slide on close. mirrors Popover/Dialog.
    if (!context.open && adaptContext.targetFullyHidden) {
      return null
    }
    return <>{contents}</>
  }

  return (
    <Portal open={context.open} zIndex={zIndex} stackZIndex={100_000}>
      <RemoveScroll enabled={context.open && !context.disablePreventBodyScroll}>
        <Dismissable
          asChild
          forceUnmount={!context.open}
          onDismiss={(details) => {
            if (details.reason !== 'focus-out') {
              itemParentContext.requestOpenChange(
                false,
                details as SelectOpenChangeDetails
              )
            }
          }}
          onEscapeKeyDown={(details) => {
            const event = details.event as unknown as KeyboardEvent | undefined
            event?.stopImmediatePropagation()
            onEscapeKeyDown?.(details)
          }}
          onInteractOutside={onInteractOutside}
          // focus changes during open should not dismiss the list
          onFocusOutside={composeEventHandlers(onFocusOutside, (e) => e.cancel(), {
            checkDefaultPrevented: false,
          })}
          onPointerDownOutside={composeEventHandlers(
            onPointerDownOutside,
            (details) => {
              const trigger = context.floatingContext?.refs?.reference?.current
              const target = details.event?.target
              if (triggerContains(trigger, target)) details.cancel()
            },
            { checkDefaultPrevented: false }
          )}
        >
          <FocusScope
            {...focusScopeProps}
            enabled={!!context.open}
            trapped
            onMountAutoFocus={(e) => {
              // prevent FocusScope from auto-focusing - floating-ui handles focus in SelectItem
              e.cancel()
            }}
            onUnmountAutoFocus={(e) => {
              // return focus to trigger on close
              e.cancel()
              const trigger = context.floatingContext?.refs?.reference?.current
              restoreTriggerFocus(trigger)
            }}
          >
            {contents}
          </FocusScope>
        </Dismissable>
      </RemoveScroll>
    </Portal>
  )
}
