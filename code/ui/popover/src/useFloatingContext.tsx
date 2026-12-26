import React from 'react'
import type { Delay, OpenChangeReason, UseFloatingOptions } from '@thestralui/floating'
import {
  createFloatingEvents,
  safePolygon,
  useDelayGroup,
  useFloatingRaw,
  useFocus,
  useHover,
  useInteractions,
  useRole,
  PopupTriggerMap,
  type FloatingInteractionContext,
} from '@thestralui/floating'

// custom floating context for hoverable popovers and tooltips.
//
// why we can't just use useHover alone:
//   useHover attaches mouseenter/mouseleave via useEffect on the current
//   reference element. in multi-trigger mode, PopperAnchor switches the
//   reference when the cursor enters a new trigger — but useEffect hasn't
//   re-run yet, so the new trigger's mouseenter is missed by useHover.
//   we handle opens ourselves via onHoverReference; useHover + safePolygon
//   handle close detection.
//
// multi-trigger gap handling:
//   when sweeping between triggers, the cursor exits safePolygon's triangle
//   (which points toward content, not sideways). we use a short grace period
//   to block safePolygon's close during the gap. if a new trigger is entered,
//   we cancel the pending close. if not, the grace timer fires it.

export type UseFloatingContextOptions = {
  open: boolean
  setOpen: (val: boolean, type?: string) => void
  disable?: boolean
  disableFocus?: boolean
  hoverable?: boolean | Record<string, any>
  // defaults to 'dialog', tooltips pass 'tooltip'
  role?: 'dialog' | 'tooltip'
  // custom focus config (tooltip passes { enabled, visibleOnly })
  focus?: Record<string, any>
  // delay group coordination for tooltips
  groupId?: string
  // explicit delay override (tooltip computes this from delay group context)
  delay?: Delay
  // explicit restMs override
  restMs?: number
  closeReasonRef?: { current?: OpenChangeReason }
}

export const useFloatingContext = ({
  open,
  setOpen,
  disable,
  disableFocus,
  hoverable,
  role: roleProp = 'dialog',
  focus: focusProp,
  groupId,
  delay: delayProp,
  restMs: restMsProp,
  closeReasonRef,
}: UseFloatingContextOptions) => {
  'use no memo'

  const openRef = React.useRef(open)
  const disableRef = React.useRef(disable)
  const roleRef = React.useRef(roleProp)
  // Delayed hover callbacks need the last committed values after rerenders.
  React.useInsertionEffect(() => {
    openRef.current = open
    disableRef.current = disable
    roleRef.current = roleProp
  }, [open, disable, roleProp])

  const events = React.useMemo(() => createFloatingEvents(), [])
  const triggerElements = React.useMemo(() => new PopupTriggerMap(), [])

  // Notify useFocus before FocusScope restores the trigger in its passive cleanup.
  React.useLayoutEffect(() => {
    const reason = closeReasonRef?.current
    if (closeReasonRef) {
      closeReasonRef.current = undefined
    }
    events.emit('openchange', { open, reason: open ? undefined : reason })
  }, [open, events, closeReasonRef])

  return React.useCallback(
    function useFloatingInteractions(props?: UseFloatingOptions) {
      const onTriggerRef = React.useRef(false)
      const restTimerRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
      const graceRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
      const pendingCloseRef = React.useRef(false)
      const isOverFloatingRef = React.useRef(false)
      const handleCloseActiveRef = React.useRef(false)

      React.useEffect(() => {
        return () => {
          clearTimeout(restTimerRef.current)
          clearTimeout(graceRef.current)
        }
      }, [])

      const focusedHint = () => {
        const node = interactionContext.elements.domReference
        return roleRef.current === 'tooltip' && node?.ownerDocument.activeElement === node
      }
      const onOpenChange = (val: boolean, event?: Event, reason?: OpenChangeReason) => {
        // A tap may synthesize mouseenter, mousemove and focus together.
        // These compatibility events are not separate hover intent.
        if (
          val &&
          roleRef.current === 'tooltip' &&
          event &&
          'sourceCapabilities' in event &&
          (event.sourceCapabilities as { firesTouchEvents?: boolean } | null)
            ?.firesTouchEvents
        )
          return
        // Scoped references own their dwell timer. An unscoped trigger
        // opens through useHover's first movement instead.
        if (val && event?.type === 'mouseenter') return
        if (val && event?.type === 'mousemove') {
          const anchor = interactionContext.elements.domReference
          if (
            onTriggerRef.current ||
            disableRef.current ||
            !anchor?.isConnected ||
            anchor.matches(':disabled,[aria-disabled=true]')
          )
            return
        }
        if (!val && (reason === 'hover' || reason === 'safe-polygon') && focusedHint())
          return
        // during trigger grace period, block safePolygon closes but remember them
        if (
          !val &&
          onTriggerRef.current &&
          (event?.type === 'mousemove' || event?.type === 'mouseleave')
        ) {
          pendingCloseRef.current = true
          return
        }
        const type =
          event?.type === 'mousemove' ||
          event?.type === 'mouseenter' ||
          event?.type === 'mouseleave'
            ? 'hover'
            : 'press'
        if (closeReasonRef) closeReasonRef.current = reason
        setOpen(val, type)
      }

      // pass open so floating-ui resets isPositioned on close — without this,
      // isPositioned stays true and the animation driver slides from old position
      const floating = useFloatingRaw({ ...props, open }) as any
      const currentHoverable = hoverable

      const dataRef = React.useRef<{ openEvent?: Event; placement?: string }>({})
      React.useInsertionEffect(() => {
        dataRef.current.placement = floating.placement
      }, [floating.placement])

      // use getters so useHover's event handlers read live ref values
      // instead of stale snapshots. without this, elements.floating is null
      // in onReferenceMouseLeave's closure (the floating portal hasn't
      // mounted yet when the effect first runs), causing safePolygon to
      // silently bail and never install its document mousemove listener.
      const floatingRefs = floating.refs
      const nullRef = { current: null }

      const interactionContext: FloatingInteractionContext = {
        open,
        onOpenChange,
        refs: {
          reference: floatingRefs?.reference || nullRef,
          floating: floatingRefs?.floating || nullRef,
          domReference: floatingRefs?.reference || nullRef,
        },
        elements: {
          get reference() {
            return floatingRefs?.reference?.current || null
          },
          get floating() {
            return floatingRefs?.floating?.current || null
          },
          get domReference() {
            return floatingRefs?.reference?.current || null
          },
        },
        dataRef,
        events,
        triggerElements,
        handleCloseActiveRef,
      }

      // delay group coordination — no-op when no FloatingDelayGroup provider exists
      const { delay: groupDelay, currentId: groupCurrentId } = useDelayGroup(
        interactionContext,
        { id: groupId }
      )

      // compute effective delay:
      // 1. if in an active delay group with another tooltip showing, use group's coordinated delay
      // 2. else use explicit delay prop if provided
      // 3. else parse from hoverable config
      const isInActiveGroup =
        groupId && groupCurrentId != null && typeof groupDelay === 'object'
      let delay: Delay
      let restMs: number
      if (isInActiveGroup) {
        const member = delayProp
        delay = {
          open: groupDelay.open,
          close:
            typeof member === 'number' ? member : (member?.close ?? groupDelay.close),
        }
        restMs = 0
      } else if (delayProp !== undefined) {
        delay = delayProp
        restMs = restMsProp ?? 0
      } else {
        delay =
          currentHoverable && typeof currentHoverable === 'object'
            ? (currentHoverable.delay ?? 0)
            : 0
        restMs =
          currentHoverable && typeof currentHoverable === 'object'
            ? (currentHoverable.restMs ?? 0)
            : 0
      }

      const currentRole = roleProp
      const currentFocus = focusProp

      const { getReferenceProps, getFloatingProps: getFloatingPropsInner } =
        useInteractions([
          useHover(
            interactionContext,
            currentHoverable
              ? {
                  enabled: !disable && !!currentHoverable,
                  delay,
                  restMs,
                  handleClose: safePolygon({
                    requireIntent: true,
                    buffer: 1,
                    __debug:
                      typeof window !== 'undefined' &&
                      new URLSearchParams(window.location.search).get('debug') ===
                        'safePolygon',
                  }),
                  ...(typeof currentHoverable === 'object' && currentHoverable),
                }
              : {
                  enabled: false,
                }
          ),
          useFocus(interactionContext, {
            enabled: !disable && !disableFocus,
            visibleOnly: true,
            ...currentFocus,
          }),
          useRole(interactionContext, { role: currentRole }),
        ])

      // track whether cursor is over the floating content element.
      //
      // why: when flushSync switches the reference element, useHover's
      // useEffect (which attaches DOM mouseleave listeners) hasn't run
      // yet, so safePolygon may not be installed. our fallback close
      // timer in onLeaveReference needs to know if the cursor reached
      // the floating content — if it did, we shouldn't close.
      //
      // why React handlers work here: unlike useHover's DOM listeners
      // (attached via useEffect, subject to timing gaps), these React
      // synthetic event handlers are attached via JSX props and work
      // immediately after render, regardless of useEffect scheduling.
      //
      // no memoization concern: this entire block runs inside the
      // useCallback factory which already produces fresh closures each
      // call ('use no memo'); getFloatingPropsInner is memoized on the
      // interaction hooks' props, and wrapping it here keeps that.
      const getFloatingProps = currentHoverable
        ? (userProps?: Record<string, any>) => {
            const merged = getFloatingPropsInner(userProps)
            const origEnter = merged.onMouseEnter
            const origLeave = merged.onMouseLeave
            return {
              ...merged,
              onMouseEnter: (e: any) => {
                isOverFloatingRef.current = true
                origEnter?.(e)
              },
              onMouseLeave: (e: any) => {
                isOverFloatingRef.current = false
                origLeave?.(e)
              },
            }
          }
        : getFloatingPropsInner

      const openDelay = typeof delay === 'number' ? delay : ((delay as any)?.open ?? 0)
      const closeDelay = typeof delay === 'number' ? delay : ((delay as any)?.close ?? 0)

      const setOpenWithDelay = () => {
        clearTimeout(restTimerRef.current)
        const anchor = interactionContext.elements.domReference
        const show = () => {
          if (
            disableRef.current ||
            !onTriggerRef.current ||
            openRef.current ||
            !anchor?.isConnected ||
            anchor !== interactionContext.elements.domReference ||
            anchor.matches(':disabled,[aria-disabled=true]')
          )
            return
          setOpen(true, 'hover')
        }
        const wait = Math.max(openDelay, restMs)
        if (wait > 0) restTimerRef.current = setTimeout(show, wait)
        else show()
      }

      return {
        ...floating,
        open,
        triggerElements,
        getReferenceProps,
        getFloatingProps,

        onHoverReference: currentHoverable
          ? (
              event: MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }
            ) => {
              if (event?.sourceCapabilities?.firesTouchEvents) return
              clearTimeout(graceRef.current)
              onTriggerRef.current = true
              pendingCloseRef.current = false
              clearTimeout(restTimerRef.current)

              if (openRef.current) return
              setOpenWithDelay()
            }
          : undefined,

        onLeaveReference: currentHoverable
          ? () => {
              clearTimeout(restTimerRef.current)
              clearTimeout(graceRef.current)
              graceRef.current = setTimeout(() => {
                onTriggerRef.current = false
                if (focusedHint()) return
                if (pendingCloseRef.current) {
                  pendingCloseRef.current = false
                  setOpen(false, 'hover')
                  return
                }
                // if still open but no pending close, safePolygon may not
                // have installed its DOM listeners yet (flushSync/useEffect
                // timing gap — exacerbated by heavy animation work on the
                // main thread). schedule a delayed fallback that closes
                // unless cursor reaches floating content.
                if (openRef.current) {
                  graceRef.current = setTimeout(
                    () => {
                      // don't force-close if safePolygon is actively tracking
                      // the cursor — it will close when the cursor exits the
                      // polygon. this prevents the fallback from racing
                      // safePolygon during slow diagonal movement.
                      if (
                        openRef.current &&
                        !focusedHint() &&
                        !isOverFloatingRef.current &&
                        !handleCloseActiveRef.current
                      ) {
                        setOpen(false, 'hover')
                      }
                    },
                    Math.max(250, closeDelay)
                  )
                }
              }, 40)
            }
          : undefined,
      }
    },
    [
      open,
      setOpen,
      closeReasonRef,
      events,
      triggerElements,
      hoverable,
      groupId,
      delayProp,
      restMsProp,
      roleProp,
      focusProp,
      disable,
      disableFocus,
    ]
  )
}
