import { useEffect, useRef } from 'react'

type CaptureHost = {
  setPointerCapture?: (id: number) => void
  releasePointerCapture?: (id: number) => void
  hasPointerCapture?: (id: number) => boolean
}
type Contact = {
  primary: boolean
  inside: boolean
  hosts: Set<CaptureHost>
  notify: (captured: boolean, host: CaptureHost) => void
}
type Owner = { host: CaptureHost; contact: Contact }

type Compose = <E extends object>(
  first: ((event: E) => void) | undefined,
  second: (event: E) => void
) => ((event: E) => void) | undefined

export function createPointerEvents(composeEventHandlers: Compose) {
  // Fabric uses pointer IDs, whereas the touch adapter uses touch identifiers.
  // Delegate unknown IDs to the host and share one capture owner across bubbling views.
  const mappedTouches = new WeakMap<CaptureHost, Map<number, Contact>>()
  const owners = new Map<number, Owner>()

  function release(id: number, owner: Owner) {
    owners.delete(id)
    owner.contact.notify(false, owner.host)
  }
  function beginTouch(host: CaptureHost, id: number, contact: Contact) {
    let touches = mappedTouches.get(host)
    if (!touches) {
      touches = new Map()
      mappedTouches.set(host, touches)
      const active = touches
      const { setPointerCapture, releasePointerCapture, hasPointerCapture } = host
      host.setPointerCapture = (id) => {
        const next = active.get(id)
        if (!next) return setPointerCapture?.call(host, id)
        const old = owners.get(id)
        if (old?.host === host) return
        if (old) release(id, old)
        owners.set(id, { host, contact: next })
        next.notify(true, host)
      }
      host.releasePointerCapture = (id) => {
        if (!active.has(id)) return releasePointerCapture?.call(host, id)
        const owner = owners.get(id)
        if (owner?.host === host) release(id, owner)
      }
      host.hasPointerCapture = (id) =>
        active.has(id)
          ? owners.get(id)?.host === host
          : (hasPointerCapture?.call(host, id) ?? false)
    }
    if (!touches.has(id)) {
      touches.set(id, contact)
      contact.hosts.add(host)
    }
  }
  function endTouch(contacts: Map<number, Contact>, id: number) {
    const contact = contacts.get(id)
    if (!contact) return
    contacts.delete(id)
    for (const host of contact.hosts) mappedTouches.get(host)?.delete(id)
    const owner = owners.get(id)
    if (owner?.contact === contact) release(id, owner)
  }

  // Fabric exposes nativeEvent, target, currentTarget and type as getter-only
  // properties. Define the pointer fields on the adapter without invoking a setter.
  function pointerEvent(source: any, fields: Record<string, unknown>) {
    return Object.create(source, Object.getOwnPropertyDescriptors(fields))
  }

  function usePointerEvents(props: any, viewProps: any) {
    const {
      onPointerDown,
      onPointerUp,
      onPointerMove,
      onPointerCancel,
      onPointerEnter,
      onPointerLeave,
      onGotPointerCapture,
      onLostPointerCapture,
    } = props
    const enabled = !!(
      onPointerDown ||
      onPointerUp ||
      onPointerMove ||
      onPointerCancel ||
      onPointerEnter ||
      onPointerLeave ||
      onGotPointerCapture ||
      onLostPointerCapture
    )
    const ref = useRef<ReturnType<typeof createPointerBindings> | null>(null)
    useEffect(() => {
      if (enabled) return ref.current?.clear
    }, [enabled])
    if (!enabled) return
    const bindings = (ref.current ??= createPointerBindings())
    bindings.attach(props, viewProps)
  }

  // A host owns one set of active contacts across renders. The current render
  // supplies the handlers, while layout and capture live for the host lifetime.
  function createPointerBindings() {
    const contacts = new Map<number, Contact>()
    let width = 0
    let height = 0
    function clear() {
      for (const id of contacts.keys()) endTouch(contacts, id)
    }
    function attach(props: any, viewProps: any) {
      const {
        onPointerDown,
        onPointerUp,
        onPointerMove,
        onPointerCancel,
        onPointerEnter,
        onPointerLeave,
        onGotPointerCapture,
        onLostPointerCapture,
      } = props
      function inside(event: any) {
        const { currentTarget, target, nativeEvent: touch } = event
        let { locationX: x, locationY: y } = touch
        // React Native reports location relative to the deepest touched child.
        // Fabric measures the receiving parent in the same root as pageX/Y.
        if (
          currentTarget !== target &&
          Number.isFinite(touch.pageX) &&
          Number.isFinite(touch.pageY)
        ) {
          currentTarget?.measure?.(
            (
              _x: number,
              _y: number,
              width: number,
              height: number,
              left: number,
              top: number
            ) => {
              if (
                width > 0 &&
                height > 0 &&
                Number.isFinite(left) &&
                Number.isFinite(top)
              ) {
                x = touch.pageX - left
                y = touch.pageY - top
              }
            }
          )
        }
        return x >= 0 && x <= width && y >= 0 && y <= height
      }
      const targetOf = (e: any) =>
        e.target && typeof e.target === 'object' ? e.target : e.currentTarget
      function normalize(e: any, phase: 'start' | 'move' | 'end') {
        const touch = e.nativeEvent
        const pointerId = touch.identifier ?? 0
        // RN synthetic events have prototype methods that operate on the source event.
        const event = pointerEvent(e, {
          clientX: touch.pageX,
          clientY: touch.pageY,
          pageX: touch.pageX,
          pageY: touch.pageY,
          offsetX: touch.locationX,
          offsetY: touch.locationY,
          pointerId,
          pointerType: touch.pointerType ?? touch.touchType ?? 'touch',
          isPrimary: touch.isPrimary ?? contacts.get(pointerId)?.primary ?? true,
          button: touch.button ?? (phase === 'move' ? -1 : 0),
          buttons: touch.buttons ?? (phase === 'end' ? 0 : 1),
          nativeEvent: touch,
          target: targetOf(e),
          currentTarget: e.currentTarget,
        })
        for (const key of [
          'stopPropagation',
          'preventDefault',
          'isPropagationStopped',
          'isDefaultPrevented',
          'persist',
        ]) {
          if (typeof e[key] === 'function') event[key] = e[key].bind(e)
        }
        return event
      }
      viewProps.onTouchStart = composeEventHandlers(viewProps.onTouchStart, (e: any) => {
        const id = e.nativeEvent.identifier ?? 0
        endTouch(contacts, id)
        const contact: Contact = {
          primary: contacts.size === 0,
          inside: inside(e),
          hosts: new Set(),
          notify(captured, host) {
            const handler = captured ? onGotPointerCapture : onLostPointerCapture
            if (handler)
              handler(
                pointerEvent(event, {
                  target: host,
                  currentTarget: host,
                  type: captured ? 'gotpointercapture' : 'lostpointercapture',
                })
              )
          },
        }
        contacts.set(id, contact)
        const event = normalize(e, 'start')
        beginTouch(e.currentTarget, id, contact)
        if (event.target !== e.currentTarget) beginTouch(event.target, id, contact)
        if (contact.inside) onPointerEnter?.(event)
        onPointerDown?.(event)
      })
      const finish =
        (
          original: ((e: any) => void) | undefined,
          handler: ((e: any) => void) | undefined
        ) =>
        (e: any) => {
          const id = e.nativeEvent.identifier ?? 0
          try {
            original?.(e)
            if (e.defaultPrevented || e.isCanceled) return
            const event = normalize(e, 'end')
            handler?.(event)
            if (contacts.get(id)?.inside) onPointerLeave?.(event)
          } finally {
            endTouch(contacts, id)
          }
        }
      viewProps.onTouchEnd = finish(viewProps.onTouchEnd, onPointerUp)
      viewProps.onTouchCancel = finish(viewProps.onTouchCancel, onPointerCancel)
      if (onPointerEnter || onPointerLeave || onPointerMove) {
        viewProps.onLayout = composeEventHandlers(viewProps.onLayout, (e: any) => {
          width = e.nativeEvent.layout.width
          height = e.nativeEvent.layout.height
        })
        viewProps.onTouchMove = composeEventHandlers(viewProps.onTouchMove, (e: any) => {
          const id = e.nativeEvent.identifier ?? 0
          const contact = contacts.get(id)
          const owner = owners.get(id)?.host
          const within = inside(e)
          const event = normalize(e, 'move')
          if (!owner && contact && contact.inside !== within) {
            contact.inside = within
            if (within) onPointerEnter?.(event)
            else onPointerLeave?.(event)
          }
          if (within || owner === e.currentTarget || owner === event.target)
            onPointerMove?.(event)
        })
      }
    }
    return { attach, clear }
  }

  return usePointerEvents
}
