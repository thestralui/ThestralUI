'use client'

// The styled list supplies its presentation to the shared Toast renderer.
import {
  Toast as ToastBehavior,
  toast,
  useToastItem,
  useToasts,
  type ExternalToast,
  type ToastListProps,
  type ToastPosition,
  type ToastRootProps,
  type ToastT,
} from './index'
import { type RefComponent } from '../../../runtime/refs/compose-refs'
import { styled } from '../../../styling/styled'
import { type ThestralUIElement } from '../../../styling/types/types'

/* -------------------------------------------------------------------------------------------------
 * Styled parts — the default skin over the unstyled @thestralui/toast primitives.
 * -----------------------------------------------------------------------------------------------*/

const toastElevation = { ink: 'rgba(0, 0, 0, 0.15)', offset: 4, blur: 12 } as const

export const ToastItem = styled(ToastBehavior.Item, {
  displayName: 'ToastItem',
  backgroundColor: 'background',
  borderRadius: '6',
  paddingHorizontal: '4',
  paddingVertical: '3',
  borderWidth: 1,
  borderColor: 'border-color',
  shadowColor: toastElevation.ink,
  shadowOffset: { width: 0, height: toastElevation.offset },
  shadowRadius: toastElevation.blur,
  outlineWidth: 'focus-visible:2px',
  outlineColor: 'focus-visible:color-8',
  outlineStyle: 'focus-visible:solid',
})

export const ToastTitle = styled(ToastBehavior.Title, {
  displayName: 'ToastTitle',
  color: 'color',
  fontWeight: '600',
  size: '4',
})

export const ToastDescription = styled(ToastBehavior.Description, {
  displayName: 'ToastDescription',
  color: 'color-11',
  size: '2',
})

// flat on purpose: the glyph is the whole affordance, so it only brightens on
// hover instead of carrying a chip of its own
export const ToastClose = styled(ToastBehavior.Close, {
  displayName: 'ToastClose',
  backgroundColor: 'transparent',
  color: 'color-9 hover:color press:color',
})

export const ToastAction = styled(ToastBehavior.Action, {
  displayName: 'ToastAction',
  borderRadius: '2',
  paddingHorizontal: '2',
  backgroundColor: 'background-press hover:background-hover press:background',
})

const parts = {
  Item: ToastItem,
  Title: ToastTitle,
  Description: ToastDescription,
  Close: ToastClose,
  Action: ToastAction,
}

const defaultParts = {
  ...parts,
  cancel: {
    button: { backgroundColor: 'transparent' },
    label: { color: 'color-11' },
  },
  action: {
    button: { backgroundColor: 'color-11 hover:color-10 press:color-9' },
    label: { fontWeight: '600', color: 'background' },
  },
} as const

const renderStyledToast: NonNullable<ToastListProps['renderItem']> = (_, renderDefault) =>
  renderDefault?.(defaultParts)

function ToastList({ renderItem = renderStyledToast }: ToastListProps) {
  return <ToastBehavior.List renderItem={renderItem} />
}

// Copy the root and its shared parts before attaching the styled parts.
const ToastRoot: RefComponent<ThestralUIElement, ToastRootProps> &
  Pick<typeof ToastBehavior, 'Viewport' | 'Icon'> = ToastBehavior

export const Toast = createToast()

function createToast() {
  return Object.assign(ToastRoot.bind(null), ToastRoot, {
    List: ToastList,
    ...parts,
  })
}

// Re-export the non-visual surface so `thestralui/toast` is a drop-in for the
// styled toast: imperative API, render hooks, and the public types.
export { toast, useToastItem, useToasts }
export type { ExternalToast, ToastPosition, ToastT }
