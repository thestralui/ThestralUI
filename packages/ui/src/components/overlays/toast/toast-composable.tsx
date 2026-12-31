'use client'

import {
  observeToastHeight,
  observeToastShortcut,
  toastHeight,
  toastContains,
  toastFocused,
  focusAdjacentToast,
} from '../../../runtime/ports/toast-viewport'
import { guardDrawnControl } from '../../../runtime/control-mode'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { htmlTemplates } from '../../../styling/html/htmlHosts'
import { AnimatePresence } from '../../../behaviors/presence/AnimatePresence'
import { isIos, isWeb as runtimeIsWeb } from '../../../runtime/environment'
import { wrapToastGesture } from '../../../behaviors/gestures/toast-gesture'
import { announceToast } from './announce-toast'
import type { GetProps, ThestralUIElement } from '../../../styling/types/types'
import type { NativeValue } from '@thestralui/core/controls/platform'
import { Slottable } from '../../../styling/Slot'
import { createStyledContext } from '../../../styling/createStyledContext'
import { styled } from '../../../styling/styled'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useComposedRefs } from '../../../runtime/refs'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useEvent } from '../../../runtime/event'
import { getPressLabelProps } from '../../../behaviors/accessibility/getPressLabelProps'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { toastMessages, toastShortcutMessages } from '../../../behaviors/messages/en'
import { useReducedMotion } from '../../../styling/motion/useReducedMotion'
import { View } from '../../../styling/types/native-view'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Portal } from '../../../behaviors/layering/Portal'
import { XStack, YStack } from '../../layout/stack'
import { SizableText, wrapChildrenInText } from '../../typography/text'
import * as React from 'react'
import type { SwipeDirection } from './toast.types'
import type { ExternalToast, ToastT, ToastUpdate } from './toast-state'
import { ToastInsetObserver } from './toast-inset-observer'
import { ToastOverflow } from './toast-overflow'
import { ToastState } from './toast-state'
import type { BurntToastOptions } from './toast.types'
import { createNativeToastQueue } from './dispatch-native-toast'
import { useAnimatedDragGesture } from '../../../behaviors/gestures/use-animated-drag-gesture'
import { useToastAnimations } from './use-toast-animations'
import {
  DefaultCloseIcon,
  ToastActionFrame,
  ToastCloseFrame,
  ToastItemFrame,
  ToastPositionWrapper,
} from './toast-item-frame'

const viewportMessages = { ...toastMessages, ...toastShortcutMessages }

const nativeIos = process.env.THESTRALUI_TARGET === 'native' && isIos
const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

// defaults
const VISIBLE_TOASTS_AMOUNT = 4
const VIEWPORT_OFFSET = 16
const TOAST_GAP = 14
const TOAST_LIFETIME = 4000
const FIXED_TOAST_HEIGHT = 72
const TIME_BEFORE_UNMOUNT = 200
const DEFAULT_HOTKEY: string[] = ['altKey', 'KeyT']

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

// Map of toastId -> height (keyed storage prevents ordering drift)
type HeightsMap = Record<string, number>

function toastKey(id: ToastT['id']) {
  return `${typeof id}:${id}`
}

interface ToastContextValue {
  rootRef?: React.Ref<ThestralUIElement>
  toasts: ToastT[]
  heights: HeightsMap
  setToastHeight: (key: string, height: number) => void
  removeToastHeight: (key: string) => void
  expanded: boolean
  setExpanded: React.Dispatch<React.SetStateAction<boolean>>
  pauseOnExpand: boolean
  interacting: boolean
  setInteracting: React.Dispatch<React.SetStateAction<boolean>>
  /** Trigger cooldown period after dismiss - prevents collapse during stack rebalance */
  triggerDismissCooldown: () => void
  /** Check if currently in dismiss cooldown */
  isInDismissCooldown: () => boolean
  removeToast: (toast: ToastT) => void
  position: ToastPosition
  duration: number
  gap: number
  visibleToasts: number
  swipeDirection: SwipeDirection
  swipeThreshold: number
  closeButton: boolean
  reducedMotion: boolean
  accessibleLayout: boolean
  toastHeight: number
  icons?: ToastIcons & { default?: React.ReactNode }
}

const ToastContext = createStyledContext<ToastContextValue>(undefined, 'Toast__')

const useToastContextValue = ToastContext.useStyledContext

function useToastContext(consumerName: string) {
  const ctx = useToastContextValue()

  if (!ctx) {
    throw new Error(`\`${consumerName}\` must be used within \`Toast\``)
  }

  return ctx
}

/* -------------------------------------------------------------------------------------------------
 * ToastItemContext - for auto-wiring Toast.Close (web only)
 * -----------------------------------------------------------------------------------------------*/

interface ToastItemContextValue {
  toast: ToastT
  handleClose: () => void
}

const ScrollableToastContext = React.createContext(false)
const ToastItemContext = React.createContext<ToastItemContextValue | null>(null)

export function useToastItem() {
  const ctx = React.useContext(ToastItemContext)
  if (!ctx) {
    throw new Error('useToastItemContext must be used within Toast.Item or Toast.List')
  }
  return ctx
}

/* -------------------------------------------------------------------------------------------------
 * Icons
 * -----------------------------------------------------------------------------------------------*/

export interface ToastIcons {
  success?: React.ReactNode
  error?: React.ReactNode
  warning?: React.ReactNode
  info?: React.ReactNode
  loading?: React.ReactNode
  close?: React.ReactNode
}

/* Icons - users provide their own via icons prop, no built-in defaults */

/* -------------------------------------------------------------------------------------------------
 * Toast (Root)
 * -----------------------------------------------------------------------------------------------*/

export interface ToastRootProps {
  children: React.ReactNode
  /**
   * Only render toasts sent to this toaster id. Untargeted toasts render in
   * roots without an id.
   */
  toasterId?: string
  /**
   * Position of the toasts on screen
   * @default 'bottom-right'
   */
  position?: ToastPosition
  /**
   * Default duration for toasts in ms
   * @default 4000
   */
  duration?: number
  /**
   * Gap between toasts in pixels
   * @default 14
   */
  gap?: number
  /**
   * Number of toasts visible at once
   * @default 4
   */
  visibleToasts?: number
  /**
   * Direction toasts can be swiped to dismiss
   * @default 'auto'
   */
  swipeDirection?: SwipeDirection
  /**
   * Distance in pixels swipe must pass to dismiss
   * @default 50
   */
  swipeThreshold?: number
  /**
   * Fixed toast height in pixels for native stacking calculations.
   * On web, heights are measured dynamically.
   * @default 56
   */
  toastHeight?: number
  /**
   * Show close button on toasts
   * @default false
   */
  closeButton?: boolean
  /**
   * When true, toasts are always expanded (fanned out) instead of stacked.
   * @default false
   */
  expand?: boolean
  /**
   * Force reduced motion mode
   */
  reducedMotion?: boolean
  /**
   * Uses Android Toast for titles, Material Snackbar for actions or descriptions, and Burnt on iOS.
   * @default settings.design or false
   */
  native?: NativeValue
  /**
   * Options for Burnt toasts on iOS
   */
  burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>
  /**
   * Options for web Notification API when native is true on web
   */
  notificationOptions?: NotificationOptions
  /**
   * Custom icons for toast types
   */
  icons?: ToastIcons
}

function resolveSwipeDirection(
  direction: SwipeDirection,
  position: ToastPosition
): Exclude<SwipeDirection, 'auto'> {
  if (direction !== 'auto') return direction
  const [yPosition, xPosition] = position.split('-') as [
    'top' | 'bottom',
    'left' | 'center' | 'right',
  ]
  if (!isWeb) {
    // on native, always use vertical swipe to avoid conflicting with
    // iOS/Android navigation back gesture (horizontal edge swipe)
    return yPosition === 'top' ? 'up' : 'down'
  }
  if (xPosition === 'left') return 'left'
  if (xPosition === 'right') return 'right'
  // center positions: horizontal swipe feels most natural
  return 'horizontal'
}

const ToastRoot = createToastRoot()
function createToastRoot() {
  const ToastRoot = createRefComponent<ThestralUIElement, ToastRootProps>(
    function ToastRoot(props, ref) {
      const {
        children,
        toasterId,
        position = 'bottom-right',
        duration = TOAST_LIFETIME,
        gap = TOAST_GAP,
        visibleToasts = VISIBLE_TOASTS_AMOUNT,
        swipeDirection: swipeDirectionProp = 'auto',
        swipeThreshold = 50,
        toastHeight = FIXED_TOAST_HEIGHT,
        closeButton = false,
        expand = false,
        reducedMotion: reducedMotionProp,
        native: requestedNative,
        burntOptions,
        notificationOptions,
        icons,
      } = props

      const native = !!shouldRenderNativePlatform(requestedNative)
      const messages = useComponentMessages(toastMessages)
      const accessibleLayout = !!useConfiguration().largeText
      const systemReducedMotion = useReducedMotion()
      const reducedMotion = reducedMotionProp ?? systemReducedMotion
      const [toasts, setToasts] = React.useState<ToastT[]>([])
      const pendingDismissals = React.useRef(
        new Map<ToastT, ReturnType<typeof setTimeout>>()
      )
      const [heights, setHeights] = React.useState<HeightsMap>({})
      const [localExpanded, setExpanded] = React.useState(false)
      const expanded = expand || localExpanded
      const [interacting, setInteracting] = React.useState(false)

      // Round + skip small changes to prevent cascading re-renders from
      // sub-pixel onLayout jitter during font loading or CSS transitions
      const setToastHeight = React.useCallback((key: string, height: number) => {
        const rounded = Math.round(height)
        setHeights((prev) => {
          const existing = prev[key]
          if (existing != null && Math.abs(existing - rounded) <= 2) return prev
          return { ...prev, [key]: rounded }
        })
      }, [])

      const removeToastHeight = React.useCallback((key: string) => {
        setHeights((prev) => {
          if (!(key in prev)) return prev
          const next = { ...prev }
          delete next[key]
          return next
        })
      }, [])

      // A measured card may move into a scroll container. Preserve its height
      // across that remount, releasing measurements when it leaves the queue.
      React.useLayoutEffect(() => {
        const active = new Set(toasts.map((item) => toastKey(item.id)))
        setHeights((current) => {
          let next = current
          for (const key of Object.keys(current)) {
            if (key.startsWith('manual:') || active.has(key)) continue
            if (next === current) next = { ...current }
            delete next[key]
          }
          return next
        })
      }, [toasts])

      // Cooldown after dismiss - prevents collapse while stack rebalances
      const dismissCooldownUntil = React.useRef(0)
      const triggerDismissCooldown = React.useCallback(() => {
        dismissCooldownUntil.current = Date.now() + 800
      }, [])
      const isInDismissCooldown = React.useCallback(
        () => Date.now() < dismissCooldownUntil.current,
        []
      )

      const queue = React.useMemo(
        () => (native ? createNativeToastQueue() : null),
        [native]
      )
      const lastChannel = React.useRef(toasterId)
      React.useLayoutEffect(() => {
        if (lastChannel.current !== toasterId) {
          lastChannel.current = toasterId
          setToasts([])
          setHeights({})
        }
        return () => queue?.dispose()
      }, [queue, toasterId])
      const receiveToast = useEvent((toast: ToastUpdate) => {
        if ('dismiss' in toast) {
          queue?.dismiss(toast.id, false)
          setToasts((toasts) =>
            toasts.map((t) =>
              t.id === toast.id && !t.delete ? { ...t, delete: true } : t
            )
          )
          return
        }
        if ('move' in toast) {
          queue?.dismiss(toast.id, false)
          setToasts((items) =>
            items.some((item) => item.id === toast.id)
              ? items.filter((item) => item.id !== toast.id)
              : items
          )
          removeToastHeight(toastKey(toast.id))
          return
        }
        if (toast.toasterId !== toasterId) return
        if (queue) {
          const handled = queue.dispatch(toast, {
            closeLabel: messages['toast.close'],
            duration,
            ...(process.env.NODE_ENV !== 'production' && {
              usesDefaultDuration: props.duration == null,
            }),
            burntOptions,
            notificationOptions,
          })
          if (!isWeb) return
          if (handled) {
            // A replacement can move from an in-app card to browser delivery.
            setToasts((items) =>
              items.some((item) => item.id === toast.id)
                ? items.filter((item) => item.id !== toast.id)
                : items
            )
            return
          }
        }

        if (
          !guardDrawnControl(
            'Toast',
            'same-style Toast',
            native ? 'native' : 'same-style'
          )
        )
          return
        setToasts((toasts) => {
          const index = toasts.findIndex((t) => t.id === toast.id)
          if (index === -1) return [toast, ...toasts]
          // A new notification with the same id revives the item while it is exiting.
          const next = toasts.slice()
          next[index] = toast
          return next
        })
      })
      React.useLayoutEffect(() => ToastState.subscribe(receiveToast), [receiveToast])

      React.useLayoutEffect(() => {
        const pending = pendingDismissals.current
        return () => {
          for (const timer of pending.values()) clearTimeout(timer)
          pending.clear()
        }
      }, [])

      React.useLayoutEffect(() => {
        const pending = pendingDismissals.current
        const exiting = new Set(
          toasts.filter((toast) => toast.delete && !pending.has(toast))
        )
        if (!exiting.size) return

        // All cards dismissed in this commit start fading together. Remove them in
        // one update. A new notification with the same ID has a different object.
        const timer = setTimeout(() => {
          for (const toast of exiting) pending.delete(toast)
          setToasts((current) => {
            const next = current.filter((toast) => !exiting.has(toast))
            return next.length === current.length ? current : next
          })
        }, TIME_BEFORE_UNMOUNT)
        for (const toast of exiting) pending.set(toast, timer)
      }, [toasts])

      // collapse when 1 toast left, or when a new toast is added while expanded
      const prevToastCountRef = React.useRef(toasts.length)
      React.useEffect(() => {
        const prevCount = prevToastCountRef.current
        prevToastCountRef.current = toasts.length

        if (toasts.length <= 1) {
          setExpanded(false)
        } else if (toasts.length > prevCount && expanded) {
          // new toast added while expanded — collapse to show the new front toast
          setExpanded(false)
        }
      }, [toasts.length, expanded])

      const removeToast = React.useCallback((toastToRemove: ToastT) => {
        ToastState.retire(toastToRemove)
        setToasts((toasts) => toasts.filter((item) => item !== toastToRemove))
      }, [])

      const swipeDirection = resolveSwipeDirection(swipeDirectionProp, position)

      const contextValue: ToastContextValue = {
        rootRef: ref,
        toasts: native && !isWeb ? [] : toasts,
        heights,
        setToastHeight,
        removeToastHeight,
        expanded,
        setExpanded,
        pauseOnExpand: localExpanded && !expand,
        interacting,
        setInteracting,
        triggerDismissCooldown,
        isInDismissCooldown,
        removeToast,
        position,
        duration,
        gap,
        visibleToasts,
        swipeDirection,
        swipeThreshold,
        toastHeight,
        closeButton,
        reducedMotion,
        accessibleLayout,
        icons,
      }

      return <ToastContext.Provider {...contextValue}>{children}</ToastContext.Provider>
    }
  )

  /* -------------------------------------------------------------------------------------------------
   * ToastViewport
   * -----------------------------------------------------------------------------------------------*/

  ToastRoot.displayName = 'Toast'
  return ToastRoot
}
const viewportMetrics = {
  center: '50%',
  edge: '100%',
  width: 356,
  zIndex: 100000,
} as const

const ToastViewportFrame = styled(View, {
  displayName: 'ToastViewport',
  position: isWeb ? ('fixed' as any) : 'absolute',
  zIndex: viewportMetrics.zIndex,
  pointerEvents: 'box-none',
  maxWidth: viewportMetrics.edge,
  // The items are absolute. Android clips accessible and touch bounds to
  // their parent, so give them the safe screen height to lay out inside.
  ...(isWeb ? { width: viewportMetrics.width } : { top: 'safe', bottom: 'safe' }),
  minHeight: 1,
})

export type ToastViewportProps = Omit<GetProps<typeof ToastViewportFrame>, 'offset'> & {
  /**
   * Offset from screen edge, kept as breathing room past the safe area: the
   * viewport edge itself sits at the `safe` style value (setup-safe-area on
   * native, env(safe-area-inset-*) on web), so pass a plain number here, not
   * `insets.top + 8`. A number sets all four sides (on native left/right
   * define the width); use the object form to move one edge without resizing
   * the toast.
   * @default 16
   */
  offset?: number | { top?: number; right?: number; bottom?: number; left?: number }
  /**
   * Hotkey to focus viewport
   */
  hotkey?: string[]
  /**
   * Aria label
   * @default 'Notifications'
   */
  label?: string
  /**
   * Portal to root
   * @default true
   */
  portalToRoot?: boolean
  /**
   * z-index for the portal container when portalToRoot is true
   * @default Number.MAX_SAFE_INTEGER
   */
  portalZIndex?: number
}

const ToastViewport = createStyledHOC(
  ToastViewportFrame,
  function ToastViewport(props: ToastViewportProps, ref) {
    const messages = useComponentMessages(viewportMessages)
    const {
      offset = VIEWPORT_OFFSET,
      hotkey = DEFAULT_HOTKEY,
      label = messages['toast.region'],
      portalToRoot = true,
      portalZIndex = Number.MAX_SAFE_INTEGER,
      onKeyDown,
      children,
      ...rest
    } = props

    const ctx = useToastContext('Toast.Viewport')
    const [screenBottom, setScreenBottom] = React.useState<number>()
    const hasToasts = ctx.toasts.length > 0
    const [viewportHeight, setViewportHeight] = React.useState(0)
    React.useEffect(() => {
      if (!isWeb || !hasToasts) return
      return observeToastHeight(setViewportHeight)
    }, [hasToasts])
    const listRef = React.useRef<ThestralUIElement>(null)
    const viewportRef = useComposedRefs(ref, listRef, ctx.rootRef)
    const hoverTimeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
    const deferredCollapseRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
    const mouseInsideRef = React.useRef(false)

    React.useEffect(() => {
      return () => {
        clearTimeout(hoverTimeoutRef.current)
        clearTimeout(deferredCollapseRef.current)
      }
    }, [])

    const [yPosition, xPosition] = ctx.position.split('-') as [
      'top' | 'bottom',
      'left' | 'center' | 'right',
    ]

    // placement: the viewport edge sits at the `safe` style value
    // (setup-safe-area on native, env(safe-area-inset-*) on web) and the
    // offset stays breathing room past it via margin. one path for both
    // platforms — no provider-insets plumbing here.
    const edgeOffset = (edge: 'top' | 'bottom' | 'left' | 'right') =>
      typeof offset === 'number' ? offset : (offset[edge] ?? VIEWPORT_OFFSET)
    const marginLeft = edgeOffset('left')
    const marginRight = edgeOffset('right')
    const available = isWeb
      ? viewportHeight - edgeOffset('top') - edgeOffset('bottom')
      : viewportHeight
    let stackHeight = 0
    if (ctx.expanded) {
      const count = Math.min(ctx.toasts.length, ctx.visibleToasts)
      for (let i = 0; i < count; i++) {
        const measured = ctx.heights[toastKey(ctx.toasts[i].id)]
        const height =
          isWeb || ctx.accessibleLayout ? measured || ctx.toastHeight : ctx.toastHeight
        stackHeight += height + (i ? ctx.gap : 0)
      }
    } else if (isWeb && hasToasts) {
      // Even a single card can outgrow the viewport when its actions stack.
      stackHeight = ctx.heights[toastKey(ctx.toasts[0].id)] ?? 0
    }
    const overflow = available > 0 && stackHeight > available

    // a number sets all four sides — on native left/right define the width,
    // so carrying a safe-area top in a number squeezes the toast into a
    // narrow column; use the object form to move one edge.
    const edgeProps =
      yPosition === 'top'
        ? { top: 'safe' as const, marginTop: edgeOffset('top') }
        : {
            bottom: screenBottom ?? ('safe' as const),
            marginBottom: edgeOffset('bottom'),
          }

    const safeEdges = { left: 'safe', marginLeft, right: 'safe', marginRight } as const
    const capped = !isWeb && rest.width == null && rest.maxWidth != null
    const sideProps =
      isWeb || rest.width != null
        ? xPosition === 'left'
          ? { left: 'safe' as const, marginLeft }
          : xPosition === 'right'
            ? { right: 'safe' as const, marginRight }
            : isWeb
              ? null
              : { alignSelf: 'center' as const }
        : capped
          ? {
              width: viewportMetrics.edge,
              ...(xPosition === 'center'
                ? { alignSelf: 'center' as const }
                : { [xPosition]: 0 }),
            }
          : safeEdges

    // web center keeps its 50% + translate centering (margins would uncenter it)
    const centerStyle =
      isWeb && xPosition === 'center'
        ? {
            left: viewportMetrics.center,
            transform: `translateX(-${viewportMetrics.center})`,
          }
        : null

    const { setExpanded } = ctx
    React.useEffect(() => {
      if (!isWeb || !hasToasts || !hotkey.length) return
      const viewport = listRef.current as React.ComponentRef<'span'> | null
      if (!viewport) return
      return observeToastShortcut(viewport, hotkey, () => setExpanded(true))
    }, [hotkey, hasToasts, setExpanded])

    const collapsedIosStack = nativeIos && ctx.toasts.length > 1 && !ctx.expanded
    const hotkeyLabel = hotkey
      .map((key) =>
        key === 'altKey' ? messages['toast.alt'] : key.replace(/^Key|^Digit|Key$/g, '')
      )
      .join('+')
    const regionLabel = hotkeyLabel
      ? messages['toast.shortcut'].replace(/\{(label|shortcut)\}/g, (_, part) =>
          part === 'label' ? label : hotkeyLabel
        )
      : label

    // A drag can focus the card on pointerdown. Only focus acquired
    // independently of a pointer should keep the timer paused on release.
    const interactions = React.useRef(new Set<number | 'focus'>()).current
    const releasePointer = (event: { nativeEvent: unknown }) => {
      interactions.delete((event.nativeEvent as PointerEvent).pointerId)
      const viewport = listRef.current as React.ComponentRef<'span'> | null
      if (!viewport) return
      if (!toastFocused(viewport)) interactions.delete('focus')
      ctx.setInteracting(interactions.size > 0)
    }
    const onFocusChange = (focused: boolean) => (event: React.FocusEvent) => {
      const internal = toastContains(
        event.currentTarget as React.ComponentRef<'span'>,
        event.relatedTarget
      )
      if (focused && interactions.size === 0) interactions.add('focus')
      if (!focused && !internal) interactions.delete('focus')
      if (!internal && (focused ? ctx.toasts.length > 1 : !ctx.isInDismissCooldown()))
        ctx.setExpanded(focused)
      ctx.setInteracting(interactions.size > 0)
    }

    // the toast has no theme of its own. the portal re-establishes the theme
    // it was mounted in at the root, and that is the theme toasts render in.
    const content = (
      <ToastViewportFrame
        ref={viewportRef}
        role={isWeb ? 'region' : undefined}
        {...(isWeb
          ? {
              'data-toast-viewport': '',
              onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
                onKeyDown?.(event)
                if (
                  event.defaultPrevented ||
                  event.nativeEvent.isComposing ||
                  event.key !== 'Escape' ||
                  event.currentTarget !== event.target
                )
                  return
                const toast = ctx.toasts
                  .slice(0, ctx.visibleToasts)
                  .find(
                    (item) =>
                      item.dismissible !== false &&
                      !item.delete &&
                      !ToastState.dismissedToasts.has(item.id)
                  )
                if (!toast) return
                event.preventDefault()
                event.stopPropagation()
                ctx.triggerDismissCooldown()
                ToastState.dismiss(toast.id)
              },
            }
          : { onKeyDown })}
        aria-label={isWeb ? regionLabel : ctx.toasts.length > 1 ? label : undefined}
        {...(nativeIos && {
          // A collapsed stack is one control. Expanded and single items expose their text and actions.
          accessible: collapsedIosStack,
          'aria-label': collapsedIosStack ? label : undefined,
          ...(collapsedIosStack && {
            role: 'button' as const,
            'aria-expanded': false,
            onAccessibilityTap: () => ctx.setExpanded(true),
          }),
          ...(ctx.expanded && { onAccessibilityEscape: () => ctx.setExpanded(false) }),
        })}
        tabIndex={-1}
        aria-live="polite"
        {...edgeProps}
        {...sideProps}
        {...(isWeb &&
          xPosition !== 'center' && {
            maxWidth: `calc(100% - ${marginLeft + marginRight}px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))`,
          })}
        {...(centerStyle ? { style: centerStyle } : null)}
        data-y-position={yPosition}
        data-x-position={xPosition}
        {...(isWeb
          ? {
              onMouseEnter: () => {
                mouseInsideRef.current = true
                clearTimeout(deferredCollapseRef.current)
                if (ctx.toasts.length > 1 && !ctx.interacting) {
                  hoverTimeoutRef.current = setTimeout(() => ctx.setExpanded(true), 50)
                }
              },
              onMouseLeave: () => {
                mouseInsideRef.current = false
                clearTimeout(hoverTimeoutRef.current)
                if (ctx.isInDismissCooldown()) {
                  // During dismiss cooldown, defer collapse until well after
                  // the exit animation completes to prevent mid-animation bounce.
                  // The cooldown is 800ms, spring exit is ~500ms — 1200ms covers both.
                  clearTimeout(deferredCollapseRef.current)
                  deferredCollapseRef.current = setTimeout(() => {
                    if (!mouseInsideRef.current) {
                      ctx.setExpanded(false)
                    }
                  }, 1200)
                } else if (!ctx.interacting) {
                  ctx.setExpanded(false)
                }
              },
              onPointerDown: (event: { nativeEvent: unknown }) => {
                clearTimeout(hoverTimeoutRef.current)
                interactions.add((event.nativeEvent as PointerEvent).pointerId)
                ctx.setInteracting(true)
              },
              onPointerUp: releasePointer,
              onPointerCancel: releasePointer,
              onLostPointerCapture: releasePointer,
            }
          : ctx.toasts.length > 1
            ? { onPress: () => ctx.setExpanded((prev) => !prev) }
            : { accessible: false })}
        {...(isWeb && {
          onFocus: onFocusChange(true),
          onBlur: onFocusChange(false),
        })}
        {...rest}
        {...(!isWeb && {
          onLayout: (event) => {
            rest.onLayout?.(event)
            setViewportHeight(event.nativeEvent.layout.height)
          },
        })}
      >
        {overflow ? (
          <ToastOverflow
            height={stackHeight}
            available={available}
            bottom={yPosition === 'bottom'}
          >
            <ScrollableToastContext.Provider value>
              {children}
            </ScrollableToastContext.Provider>
          </ToastOverflow>
        ) : (
          children
        )}
      </ToastViewportFrame>
    )

    // Yoga pins a max-width absolute child with both edges set to the leading
    // edge. Fill the safe area separately so the capped card can align inside it.
    const viewport = capped ? (
      <View
        position="absolute"
        top={0}
        bottom={0}
        {...safeEdges}
        pointerEvents="box-none"
        zIndex={rest.zIndex ?? viewportMetrics.zIndex}
      >
        {content}
      </View>
    ) : (
      content
    )
    const placed = portalToRoot ? (
      <Portal zIndex={portalZIndex}>
        <ToastContext.Provider {...ctx}>{viewport}</ToastContext.Provider>
      </Portal>
    ) : (
      viewport
    )
    return !isWeb && yPosition === 'bottom' ? (
      <>
        <ToastInsetObserver portalToRoot={portalToRoot} onInset={setScreenBottom} />
        {placed}
      </>
    ) : (
      placed
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * ToastList - handles iteration and AnimatePresence
 * -----------------------------------------------------------------------------------------------*/

export interface ToastItemRenderProps {
  toast: ToastT
  index: number
  handleClose: () => void
}

type ToastActionAppearance = {
  button?: Pick<GetProps<typeof ToastActionFrame>, 'backgroundColor'>
  label?: Pick<GetProps<typeof SizableText>, 'color' | 'fontWeight'>
}

interface ToastParts {
  Item: React.ComponentType<Pick<ToastItemProps, 'toast' | 'index' | 'children'>>
  Title: React.ComponentType<React.PropsWithChildren>
  Description: React.ComponentType<React.PropsWithChildren>
  Close: React.ComponentType<Pick<GetProps<typeof ToastCloseFrame>, 'alignSelf'>>
  Action: React.ComponentType<GetProps<typeof ToastActionFrame>>
  action?: ToastActionAppearance
  cancel?: ToastActionAppearance
}

export interface ToastListProps {
  /** Render each toast, optionally using the default layout with custom parts. */
  renderItem?: (
    props: ToastItemRenderProps,
    renderDefault?: (parts: ToastParts) => React.ReactNode
  ) => React.ReactNode
}

function ToastList({ renderItem }: ToastListProps) {
  const ctx = useToastContext('Toast.List')

  // render all toasts — hidden ones have opacity 0 but stay mounted
  // so they smoothly transition when visible toasts are dismissed

  return (
    <AnimatePresence>
      {ctx.toasts.map((toast, index) => {
        const handleClose = () => {
          if (toast.dismissible === false) return
          ctx.removeToast(toast)
          toast.onDismiss?.(toast)
        }

        const item: ToastItemRenderProps = { toast, index, handleClose }

        const renderDefault = (parts: ToastParts) => (
          <parts.Item toast={toast} index={index}>
            {toast.jsx ?? <DefaultToastContent parts={parts} context={ctx} />}
          </parts.Item>
        )

        return (
          <ToastItemContext.Provider key={toastKey(toast.id)} value={item}>
            {renderItem ? renderItem(item, renderDefault) : renderDefault(Toast)}
          </ToastItemContext.Provider>
        )
      })}
    </AnimatePresence>
  )
}

/* -------------------------------------------------------------------------------------------------
 * DefaultToastContent - default rendering for toast items
 * -----------------------------------------------------------------------------------------------*/

function DefaultToastContent({
  parts,
  context: ctx,
}: {
  parts: ToastParts
  context: ToastContextValue
}) {
  const { toast, handleClose } = useToastItem()

  const title = typeof toast.title === 'function' ? toast.title() : toast.title
  const description =
    typeof toast.description === 'function' ? toast.description() : toast.description
  const lastAnnouncement = React.useRef<ToastT | undefined>(undefined)
  const visible = ctx.toasts.indexOf(toast) < ctx.visibleToasts
  React.useEffect(() => {
    if (
      !nativeIos ||
      toast.type !== 'error' ||
      !visible ||
      toast.delete ||
      lastAnnouncement.current === toast
    )
      return
    lastAnnouncement.current = toast
    announceToast(title, description)
  }, [toast, title, description, visible])

  function contentText(Part: ToastParts['Title'], text: React.ReactNode) {
    return text == null || typeof text === 'boolean' ? null : <Part>{text}</Part>
  }

  function actionButton(kind: 'action' | 'cancel') {
    const action = toast[kind]
    if (!action) return null
    return (
      <parts.Action
        {...parts[kind]?.button}
        onPress={(event: any) => {
          action.onClick?.(event)
          if (kind === 'cancel' || !event.defaultPrevented) handleClose()
        }}
      >
        <SizableText
          size="2"
          flexShrink={1}
          {...(isWeb && { minWidth: 0, overflowWrap: 'anywhere' as const })}
          {...parts[kind]?.label}
        >
          {action.label}
        </SizableText>
      </parts.Action>
    )
  }

  const direction = ctx.accessibleLayout ? 'column' : 'row'
  const cancel = actionButton('cancel')
  const action = actionButton('action')
  const actions = (cancel || action) && (
    <XStack
      flexDirection={direction}
      flexWrap={ctx.accessibleLayout ? undefined : 'wrap'}
      gap="2"
      marginTop={isWeb && ctx.accessibleLayout ? '3' : '2'}
    >
      {cancel}
      {action}
    </XStack>
  )
  const close = (toast.closeButton ?? ctx.closeButton) && toast.dismissible !== false && (
    <parts.Close alignSelf="flex-start" />
  )
  const heading = contentText(parts.Title, title)
  const detail = contentText(parts.Description, description)

  if (isWeb) {
    // Line up actions with the text. At large sizes put the icon in the
    // header with Close so the stacked buttons get the full card width.
    return (
      <XStack alignItems="flex-start" gap="3">
        {!ctx.accessibleLayout && <ToastIcon />}
        <YStack flex={1} minWidth={0}>
          <XStack alignItems="flex-start" gap="3">
            {ctx.accessibleLayout && <ToastIcon />}
            <YStack flex={1} minWidth={0} gap="1">
              {heading}
              {detail}
            </YStack>
            {close}
          </XStack>
          {actions}
        </YStack>
      </XStack>
    )
  }

  return (
    <XStack
      flexDirection={direction}
      alignItems={ctx.accessibleLayout ? 'stretch' : 'flex-start'}
      gap="3"
    >
      <ToastIcon />
      <YStack flex={ctx.accessibleLayout ? undefined : 1} minWidth={0} gap="1">
        {heading}
        {detail}
        {actions}
      </YStack>
      {close}
    </XStack>
  )
}

/* ToastPositionWrapper, ToastItemFrame imported from ./ToastItemFrame */

/* -------------------------------------------------------------------------------------------------
 * DragWrapper - handles drag gestures with proper event handling
 * -----------------------------------------------------------------------------------------------*/

interface DragWrapperProps {
  swipeDisabled: boolean
  animatedStyle: any
  gestureHandlers: any
  gesture: any
  AnimatedView: any
  dragRef: React.RefObject<HTMLDivElement | null>
  children: React.ReactNode
}

function DragWrapper({
  swipeDisabled,
  animatedStyle,
  gestureHandlers,
  gesture,
  AnimatedView,
  dragRef,
  children,
}: DragWrapperProps) {
  const scrolling = React.useContext(ScrollableToastContext)
  if (isWeb) {
    return React.cloneElement(
      htmlTemplates.div,
      {
        ref: dragRef,
        style: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: scrolling ? 'pan-y' : swipeDisabled ? 'auto' : 'none',
          cursor: 'default',
        },
        ...gestureHandlers,
      },
      children
    )
  }

  // when RNGH gesture is available, wrap with GestureDetector + plain View
  // (GestureDetector needs a native View to attach handlers to)
  if (gesture) {
    const wrapped = wrapToastGesture(
      gesture,
      <View style={{ flex: 1 }} {...({ collapsable: false } as any)}>
        <AnimatedView style={[{ flex: 1 }, animatedStyle]}>{children}</AnimatedView>
      </View>
    )
    if (wrapped) return wrapped
  }

  // fallback: PanResponder handlers
  return (
    <AnimatedView style={[{ flex: 1 }, animatedStyle]} {...gestureHandlers}>
      {children}
    </AnimatedView>
  )
}

/* -------------------------------------------------------------------------------------------------
 * ToastItem (the wrapper with stacking/drag)
 * -----------------------------------------------------------------------------------------------*/

export type ToastItemProps = GetProps<typeof ToastItemFrame> & {
  toast: ToastT
  index: number
  children: React.ReactNode
}

const ToastItemInner = createStyledHOC(
  ToastItemFrame,
  function ToastItem(props: ToastItemProps, ref) {
    const { toast, index, children, onLayout, onKeyDown, ...rest } = props
    const ctx = useToastContext('Toast.Item')
    const itemRef = React.useRef<ThestralUIElement>(null)
    const composedRef = useComposedRefs(ref, itemRef)

    const [mounted, setMounted] = React.useState(false)
    const [locallyDismissed, setLocallyDismissed] = React.useState<ToastT>()
    const removed = !!toast.delete || locallyDismissed === toast
    const [swipeOut, setSwipeOut] = React.useState(false)
    // Freeze stackY at swipe time — context re-renders recalculate stackY
    // but the exiting toast should stay at its pre-removal position
    const swipeExitYRef = React.useRef<number | null>(null)

    const isFront = index === 0
    const isVisible = index < ctx.visibleToasts
    const toastType = toast.type ?? 'default'
    const liveRegion = toastType === 'error' ? 'assertive' : 'polite'
    const dismissible = toast.dismissible !== false
    const duration = toast.duration ?? ctx.duration
    const paused = removed || !isVisible || ctx.pauseOnExpand || ctx.interacting

    const isTop = ctx.position.startsWith('top')
    const timer = React.useRef<{
      id?: ReturnType<typeof setTimeout>
      deadline?: number
      remaining: number
    }>({ remaining: duration }).current

    // Expanded accessibility text needs the measured height on either platform.
    // Manual items are outside the observer's ordering. Their supplied
    // index identifies the preceding card even when no list is present.
    const manual = !ctx.toasts.some((item) => item.id === toast.id)
    const heightKey = manual ? `manual:${index}` : toastKey(toast.id)
    const measureExpanded = manual || isWeb || ctx.accessibleLayout
    let expandedOffset = 0
    if (measureExpanded) {
      const preceding = manual ? index : Math.min(index, ctx.toasts.length)
      for (let i = 0; i < preceding; i++) {
        const height = ctx.heights[manual ? `manual:${i}` : toastKey(ctx.toasts[i].id)]
        if (height !== 0) expandedOffset += (height ?? ctx.toastHeight) + ctx.gap
      }
    } else {
      expandedOffset = index * (ctx.toastHeight + ctx.gap)
    }

    const stackDirection = isTop ? 1 : -1
    const currentY = stackDirection * (ctx.expanded ? expandedOffset : ctx.gap * index)
    const currentScale = !ctx.expanded && !isFront ? 1 - index * 0.05 : 1
    const frontToast = ctx.toasts.find(({ id }) => ctx.heights[toastKey(id)] > 0)
    // Collapsed cards share the front card's height. Web measures expanded cards.
    const collapsedHeight =
      !isFront && frontToast ? ctx.heights[toastKey(frontToast.id)] : undefined
    const currentHeight = ctx.expanded
      ? isWeb && !ctx.accessibleLayout
        ? ctx.heights[heightKey] || undefined
        : undefined
      : collapsedHeight
    const lastLayout = React.useRef({
      y: currentY,
      scale: currentScale,
      height: currentHeight,
    })
    React.useLayoutEffect(() => {
      if (!removed)
        lastLayout.current = { y: currentY, scale: currentScale, height: currentHeight }
    }, [removed, currentY, currentScale, currentHeight])

    // timer — no height-zeroing needed here because auto-dismiss only fires
    // when not expanded/interacting (timer is paused during hover)
    const pauseTimer = useEvent(() => {
      clearTimeout(timer.id)
      if (timer.deadline !== undefined) {
        timer.remaining = Math.max(0, timer.deadline - Date.now())
        timer.deadline = undefined
      }
    })

    // Pausing first keeps at most one timeout and continues from the time left.
    const startTimer = React.useCallback(() => {
      pauseTimer()
      if (duration === Number.POSITIVE_INFINITY || toastType === 'loading') return
      timer.deadline = Date.now() + timer.remaining
      timer.id = setTimeout(() => {
        if (ToastState.dismissedToasts.has(toast.id)) return
        ToastState.retire(toast)
        setLocallyDismissed(toast)
        toast.onAutoClose?.(toast)
      }, timer.remaining)
    }, [duration, toastType, toast, timer, pauseTimer])

    const resumeTimer = useEvent(() => {
      if (paused) return
      startTimer()
    })

    // A new notice or duration restarts the countdown. Runs before the timer effect below.
    React.useEffect(() => {
      timer.remaining = duration
      timer.deadline = undefined
    }, [duration, timer, toast])

    React.useEffect(() => {
      setMounted(true)
    }, [])

    const { removeToast, removeToastHeight } = ctx
    React.useEffect(() => {
      if (!removed || swipeOut || toast.delete) return
      const timeout = setTimeout(() => removeToast(toast), TIME_BEFORE_UNMOUNT)
      return () => clearTimeout(timeout)
    }, [removed, swipeOut, toast, removeToast])

    React.useEffect(() => {
      // all toasts have independent timers (same as Sonner)
      // stagger comes from creation time differences
      if (paused) {
        pauseTimer()
      } else {
        startTimer()
      }
      return () => {
        clearTimeout(timer.id)
      }
    }, [paused, startTimer, pauseTimer, timer])

    // animations
    const {
      setDragOffset,
      springBack,
      animateOut,
      animatedStyle,
      AnimatedView,
      dragRef,
    } = useToastAnimations(ctx.reducedMotion)

    const scrolling = React.useContext(ScrollableToastContext)
    const swipeDisabled = scrolling || !dismissible || toastType === 'loading'
    const { isDragging, gestureHandlers, gesture } = useAnimatedDragGesture({
      direction: ctx.swipeDirection,
      threshold: ctx.swipeThreshold,
      disabled: swipeDisabled,
      expanded: ctx.expanded,
      onDragStart: pauseTimer,
      onDragMove: setDragOffset,
      onDismiss: (exitDirection, velocity) => {
        // Trigger cooldown to prevent collapse while stack rebalances
        ctx.triggerDismissCooldown()
        setSwipeOut(true)
        // freeze stackY at swipe time — after removeToast, context re-renders
        // recalculate expandedOffset with the wrong toast array
        swipeExitYRef.current = currentY
        setLocallyDismissed(toast)
        ctx.removeToast(toast)
        toast.onDismiss?.(toast)
        animateOut(exitDirection, velocity)
      },
      onCancel: () => springBack(resumeTimer),
    })

    // Only the front card has its natural height while the stack is collapsed.
    const { expanded, setToastHeight } = ctx
    const handleLayout = React.useCallback(
      (event: any) => {
        onLayout?.(event)
        if (removed) return
        if ((!measureExpanded || !expanded) && index !== 0) return
        // The web layout event may include ancestor transforms. Stack
        // offsets use layout pixels before those transforms are applied.
        const height = isWeb ? toastHeight(itemRef.current) : undefined
        setToastHeight(heightKey, height ?? event.nativeEvent.layout.height)
      },
      [heightKey, setToastHeight, index, expanded, measureExpanded, removed, onLayout]
    )

    React.useEffect(() => {
      if (manual) return () => removeToastHeight(heightKey)
    }, [manual, heightKey, removeToastHeight])

    const handleClose = useEvent(() => {
      if (!dismissible || removed) return
      ctx.triggerDismissCooldown()
      ToastState.retire(toast)
      setLocallyDismissed(toast)
      toast.onDismiss?.(toast)
    })

    const itemContextValue = React.useMemo<ToastItemContextValue>(
      () => ({ toast, handleClose }),
      [toast, handleClose]
    )

    const stackY = removed ? lastLayout.current.y : currentY
    const stackHeight = removed ? lastLayout.current.height : currentHeight

    // An ordinary dismissal fades while the card is still in the list. Once
    // that fade is over, there is no visible stack movement left to animate.
    const fadingOut = removed && !swipeOut
    const opacity = fadingOut ? 0 : `${isVisible ? 1 : 0} enter:0 exit:0`
    const computedZIndex = removed ? 0 : ctx.visibleToasts - index + 1
    const computedPointerEvents = isVisible ? 'auto' : 'none'

    // gap filler for hover stability
    const gapFillerHeight = ctx.expanded ? ctx.gap + 1 : 0

    return (
      <ToastPositionWrapper
        testID={rest.testID}
        data-mounted={String(mounted)}
        data-removed={String(removed)}
        data-swipe-out={String(swipeOut)}
        data-visible={String(isVisible)}
        {...((!isVisible || (isWeb && removed)) &&
          (isWeb
            ? { inert: true, ...(!isVisible && { 'aria-hidden': true }) }
            : {
                accessibilityElementsHidden: true,
                importantForAccessibility: 'no-hide-descendants' as const,
              }))}
        data-front={String(isFront)}
        data-index={String(index)}
        data-type={toastType}
        data-expanded={String(ctx.expanded)}
        transition={
          isDragging || ctx.reducedMotion
            ? undefined
            : {
                duration: removed ? TIME_BEFORE_UNMOUNT : 400,
                exit: fadingOut ? 'none' : undefined,
                // height only collapses the stack on web; native relayouts
                properties: isWeb ? 'transform, opacity, height' : 'transform, opacity',
              }
        }
        y={
          ctx.reducedMotion
            ? stackY
            : // every value needs an explicit `px` — a bare number inside a
              // transition string is a string, so `-14` would resolve as the
              // space token `-14` (= -56px) instead of -14 pixels
              `${stackY}px enter:${isTop ? -80 : 80}px exit:${
                swipeOut ? (swipeExitYRef.current ?? stackY) : stackY
              }px`
        }
        scale={removed ? lastLayout.current.scale : currentScale}
        opacity={opacity}
        zIndex={computedZIndex}
        height={stackHeight}
        overflow="visible"
        pointerEvents={computedPointerEvents as any}
        top={isTop ? 0 : undefined}
        bottom={isTop ? undefined : 0}
        {...(!isFront && {
          style: { transformOrigin: isTop ? 'top center' : 'bottom center' },
        })}
      >
        <DragWrapper
          swipeDisabled={swipeDisabled}
          animatedStyle={animatedStyle}
          gestureHandlers={gestureHandlers}
          gesture={gesture}
          AnimatedView={AnimatedView}
          dragRef={dragRef}
        >
          <ToastItemContext.Provider value={itemContextValue}>
            <ToastItemFrame
              ref={isWeb ? composedRef : ref}
              style={toast.style as ToastItemProps['style']}
              {...(isWeb && { className: toast.className })}
              role={toastType === 'error' ? 'alert' : 'status'}
              {...(nativeIos && { accessible: false })}
              {...(isWeb
                ? { 'aria-live': liveRegion }
                : { accessibilityLiveRegion: liveRegion })}
              aria-atomic
              tabIndex={isVisible && (!isWeb || !removed) ? 0 : -1}
              onLayout={handleLayout}
              {...(!isWeb && { onKeyDown })}
              {...(isWeb && {
                'data-toast-card': isVisible && !removed ? '' : undefined,
                onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
                  onKeyDown?.(event)
                  if (
                    event.defaultPrevented ||
                    event.nativeEvent.isComposing ||
                    event.key !== 'Escape' ||
                    !dismissible ||
                    removed
                  )
                    return
                  event.preventDefault()
                  event.stopPropagation()
                  focusAdjacentToast(event.currentTarget)
                  handleClose()
                },
              })}
              // native stacks in a column, so a card sized to the front toast only
              // shrinks to that height when it fills it (web stretches in its row)
              {...(!isWeb && stackHeight != null && { flex: 1 })}
              {...rest}
            >
              {/* gap filler to prevent hover flicker */}
              {gapFillerHeight > 0 && (
                <View
                  position="absolute"
                  left={0}
                  right={0}
                  height={gapFillerHeight}
                  pointerEvents="auto"
                  {...(isTop
                    ? { top: viewportMetrics.edge }
                    : { bottom: viewportMetrics.edge })}
                />
              )}
              {rest.asChild ? <Slottable>{children}</Slottable> : children}
            </ToastItemFrame>
          </ToastItemContext.Provider>
        </DragWrapper>
      </ToastPositionWrapper>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * ToastTitle
 * -----------------------------------------------------------------------------------------------*/

// Structural (unstyled) — text color/weight/size live in the thestralui skin
// (toast.skin.tsx).
const ToastTitle = styled(SizableText, {
  displayName: 'ToastTitle',
})

/* -------------------------------------------------------------------------------------------------
 * ToastDescription
 * -----------------------------------------------------------------------------------------------*/

// Structural (unstyled) — text color/size live in the thestralui skin.
const ToastDescription = styled(SizableText, {
  displayName: 'ToastDescription',
})

/* -------------------------------------------------------------------------------------------------
 * ToastClose - auto-wired to dismiss current toast
 * -----------------------------------------------------------------------------------------------*/

const ToastClose = createStyledHOC(ToastCloseFrame, function ToastClose(props, ref) {
  const item = React.useContext(ToastItemContext)
  const ctx = useToastContext('Toast.Close')
  const messages = useComponentMessages(toastMessages)
  const mark = props.children ?? ctx.icons?.close ?? <DefaultCloseIcon />

  return (
    <ToastCloseFrame
      ref={ref}
      {...(!props.accessibilityLabel &&
        (!isWeb || !props['aria-label']) &&
        !props.accessibilityLabelledBy &&
        !props['aria-labelledby'] &&
        getPressLabelProps(props.children, messages['toast.close']))}
      {...props}
      onPress={(event) => {
        props.onPress?.(event)
        if (!event.defaultPrevented) item?.handleClose()
      }}
    >
      {isWeb || props.asChild
        ? mark
        : wrapChildrenInText(SizableText, { children: mark })}
    </ToastCloseFrame>
  )
})

/* -------------------------------------------------------------------------------------------------
 * ToastAction
 * -----------------------------------------------------------------------------------------------*/

const ToastAction = createStyledHOC(ToastActionFrame, function ToastAction(props, ref) {
  return <ToastActionFrame ref={ref} {...props} />
})

/* -------------------------------------------------------------------------------------------------
 * ToastIcon - renders icon based on toast type
 * -----------------------------------------------------------------------------------------------*/

function ToastIcon(_props: { children?: React.ReactNode }) {
  const ctx = useToastContext('Toast.Icon')
  const toast = React.useContext(ToastItemContext)?.toast
  if (!toast) return null

  const icon =
    toast.icon === undefined ? ctx.icons?.[toast.type ?? 'default'] : toast.icon
  if (toast.icon === undefined && !icon) return null

  return (
    <View flexShrink={0} marginTop="0-5">
      {isWeb ? icon : wrapChildrenInText(SizableText, { children: icon })}
    </View>
  )
}

/* -------------------------------------------------------------------------------------------------
 * useToasts hook for rendering
 * -----------------------------------------------------------------------------------------------*/

export function useToasts() {
  const { toasts, expanded, position, closeButton } = useToastContext('useToasts')
  return { toasts, expanded, position, closeButton }
}

/* -------------------------------------------------------------------------------------------------
 * Export
 * -----------------------------------------------------------------------------------------------*/

export const Toast = withStaticProperties(ToastRoot, {
  Viewport: ToastViewport,
  List: ToastList,
  Item: ToastItemInner,
  Title: ToastTitle,
  Description: ToastDescription,
  Close: ToastClose,
  Action: ToastAction,
  Icon: ToastIcon,
})

export type { ToastT, ExternalToast }
