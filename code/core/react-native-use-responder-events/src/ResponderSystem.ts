/**
 * Copyright (c) Nicolas Gallagher
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ResponderEvent } from './createResponderEvent'
import { createResponderEvent } from './createResponderEvent'
import { ResponderTouchHistoryStore } from './ResponderTouchHistoryStore'
import {
  BLUR,
  CONTEXT_MENU,
  MOUSE_DOWN,
  MOUSE_MOVE,
  MOUSE_UP,
  MOUSE_CANCEL,
  TOUCH_START,
  TOUCH_MOVE,
  TOUCH_END,
  TOUCH_CANCEL,
  SCROLL,
  SELECT,
  SELECTION_CHANGE,
  isCancelish,
  isEndish,
  isMoveish,
  isScroll,
  isSelectionChange,
  isStartish,
} from './types'
import {
  getLowestCommonAncestor,
  getResponderPaths,
  hasTargetTouches,
  hasValidSelection,
  isPrimaryPointerDown,
  setResponderId,
} from './utils'

/* ------------ TYPES ------------ */

type ResponderId = string

// Hooks register string IDs. Hosts can also register numeric IDs directly.
type PathId = ResponderId | number
type ResponderPaths = { idPath: PathId[]; nodePath: EventTarget[] }

type ActiveResponderInstance = {
  id: PathId
  idPath: PathId[]
  node: EventTarget
}

type EmptyResponderInstance = {
  id: null
  idPath: null
  node: null
}

type ResponderInstance = ActiveResponderInstance | EmptyResponderInstance

export type ResponderConfig = {
  // Direct responder events dispatched directly to responder. Do not bubble.
  onResponderEnd?: ((e: ResponderEvent) => void) | null
  onResponderGrant?: ((e: ResponderEvent) => void | boolean) | null
  onResponderMove?: ((e: ResponderEvent) => void) | null
  onResponderRelease?: ((e: ResponderEvent) => void) | null
  onResponderReject?: ((e: ResponderEvent) => void) | null
  onResponderStart?: ((e: ResponderEvent) => void) | null
  onResponderTerminate?: ((e: ResponderEvent) => void) | null
  onResponderTerminationRequest?: ((e: ResponderEvent) => boolean) | null
  // On pointer down, should this element become the responder?
  onStartShouldSetResponder?: ((e: ResponderEvent) => boolean) | null
  onStartShouldSetResponderCapture?: ((e: ResponderEvent) => boolean) | null
  // On pointer move, should this element become the responder?
  onMoveShouldSetResponder?: ((e: ResponderEvent) => boolean) | null
  onMoveShouldSetResponderCapture?: ((e: ResponderEvent) => boolean) | null
  // On scroll, should this element become the responder? Do no bubble
  onScrollShouldSetResponder?: ((e: ResponderEvent) => boolean) | null
  onScrollShouldSetResponderCapture?: ((e: ResponderEvent) => boolean) | null
  // On text selection change, should this element become the responder?
  onSelectionChangeShouldSetResponder?: ((e: ResponderEvent) => boolean) | null
  onSelectionChangeShouldSetResponderCapture?: ((e: ResponderEvent) => boolean) | null
}

const emptyObject = {}

/* ------------ IMPLEMENTATION ------------ */

type NegotiationHandler = Extract<
  keyof ResponderConfig,
  `on${string}ShouldSetResponder${string}`
>
type Registration = [NegotiationHandler, NegotiationHandler, { bubbles: boolean }]

const startRegistration: Registration = [
  'onStartShouldSetResponderCapture',
  'onStartShouldSetResponder',
  { bubbles: true },
]
const moveRegistration: Registration = [
  'onMoveShouldSetResponderCapture',
  'onMoveShouldSetResponder',
  { bubbles: true },
]
const scrollRegistration: Registration = [
  'onScrollShouldSetResponderCapture',
  'onScrollShouldSetResponder',
  { bubbles: false },
]
const selectionRegistration: Registration = [
  'onSelectionChangeShouldSetResponderCapture',
  'onSelectionChangeShouldSetResponder',
  { bubbles: true },
]
const shouldSetResponderEvents: Partial<Record<string, Registration>> = {
  [SELECT]: selectionRegistration,
  [SELECTION_CHANGE]: selectionRegistration,
  [TOUCH_START]: startRegistration,
  [MOUSE_DOWN]: startRegistration,
  [TOUCH_MOVE]: moveRegistration,
  [MOUSE_MOVE]: moveRegistration,
  [SCROLL]: scrollRegistration,
}

const emptyResponder = { id: null, idPath: null, node: null }
class ResponderState {
  readonly responderListenersMap = new Map<PathId, ResponderConfig>()
  isEmulatingMouseEvents = false
  trackedTouchCount = 0
  currentResponder: ResponderInstance = emptyResponder
  responderTouchHistoryStore = new ResponderTouchHistoryStore()
}

const systems = new WeakMap<Document, ResponderState>()

function systemFor(doc: Document) {
  let state = systems.get(doc)
  if (!state) {
    state = new ResponderState()
    systems.set(doc, state)
  }
  return state
}

function getResponderConfig(state: ResponderState, id: PathId): ResponderConfig {
  const config = state.responderListenersMap.get(id)
  return config != null ? config : emptyObject
}

function dispatchDirect(
  config: ResponderConfig,
  name: keyof ResponderConfig,
  event: ResponderEvent,
  node?: EventTarget
) {
  const handler = config[name]
  if (handler == null) return
  if (node !== undefined) event.currentTarget = node
  event.dispatchConfig.registrationName = name
  return handler(event)
}

/**
 * Process native events
 *
 * A single event listener is used to manage the responder system.
 * All pointers are tracked in the ResponderTouchHistoryStore. Native events
 * are interpreted in terms of the Responder System and checked to see if
 * the responder should be transferred. Each host node that is attached to
 * the Responder System has an ID, which is used to look up its associated
 * callbacks.
 */
function eventListener(domEvent: any) {
  // Blur also arrives on the owning window.
  const doc = domEvent.currentTarget.document ?? domEvent.currentTarget
  const state = systemFor(doc)
  const eventType = domEvent.type
  const eventTarget = domEvent.target

  /**
   * Manage emulated events and early bailout.
   * Since PointerEvent is not used yet (lack of support in older Safari), it's
   * necessary to manually manage the mess of browser touch/mouse events.
   * And bailout early for termination events when there is no active responder.
   */

  // Flag when browser may produce emulated events
  if (eventType === TOUCH_START) {
    state.isEmulatingMouseEvents = true
  }
  // Remove flag when browser will not produce emulated events
  if (eventType === TOUCH_MOVE || state.trackedTouchCount > 1) {
    state.isEmulatingMouseEvents = false
  }
  if (
    eventType === MOUSE_MOVE &&
    domEvent.buttons === 0 &&
    state.trackedTouchCount > 0 &&
    !state.isEmulatingMouseEvents
  ) {
    // A release outside the document may not produce a mouseup here.
    terminateResponder(doc)
    return
  }
  // Ignore various events in particular circumstances
  if (
    // Ignore browser emulated mouse events
    (eventType === MOUSE_DOWN && state.isEmulatingMouseEvents) ||
    (eventType === MOUSE_MOVE && state.isEmulatingMouseEvents) ||
    // Ignore mousemove if a mousedown didn't occur first
    (eventType === MOUSE_MOVE && state.trackedTouchCount < 1)
  ) {
    return
  }
  // Remove flag after emulated events are finished
  if (state.isEmulatingMouseEvents && eventType === MOUSE_UP) {
    if (state.trackedTouchCount === 0) {
      state.isEmulatingMouseEvents = false
    }
    return
  }

  const isStartEvent = isStartish(eventType) && isPrimaryPointerDown(domEvent)
  const isMoveEvent = isMoveish(eventType)
  const isEndEvent = isEndish(eventType)
  const isScrollEvent = isScroll(eventType)
  const isSelectionChangeEvent = isSelectionChange(eventType)
  const responderEvent = createResponderEvent(domEvent, state.responderTouchHistoryStore)

  /**
   * Record the state of active pointers
   */

  if (isStartEvent || isMoveEvent || isEndEvent) {
    if (domEvent.touches) {
      state.trackedTouchCount = domEvent.touches.length
    } else {
      if (isStartEvent) {
        state.trackedTouchCount = 1
      } else if (isEndEvent) {
        state.trackedTouchCount = 0
      }
    }
    state.responderTouchHistoryStore.recordTouchTrack(
      eventType,
      responderEvent.nativeEvent as any
    )
  }

  /**
   * Responder System logic
   */

  let eventPaths: ResponderPaths | null = getResponderPaths(domEvent)
  let wasNegotiated = false
  let wantsResponder

  // If an event occured that might change the current responder...
  if (isStartEvent || isMoveEvent || isScrollEvent || isSelectionChangeEvent) {
    // If there is already a responder, prune the event paths to the lowest common ancestor
    // of the existing responder and deepest target of the event.
    const currentResponderIdPath = state.currentResponder.idPath
    const eventIdPath = eventPaths.idPath

    if (currentResponderIdPath != null && eventIdPath != null) {
      const lowestCommonAncestor = getLowestCommonAncestor(
        currentResponderIdPath,
        eventIdPath
      )
      if (lowestCommonAncestor != null) {
        const indexOfLowestCommonAncestor = eventIdPath.indexOf(lowestCommonAncestor)
        // Skip the current responder so it doesn't receive unexpected "shouldSet" events.
        const index =
          indexOfLowestCommonAncestor +
          (lowestCommonAncestor === state.currentResponder.id ? 1 : 0)
        eventPaths = {
          idPath: eventIdPath.slice(index),
          nodePath: eventPaths.nodePath.slice(index),
        }
      } else {
        eventPaths = null
      }
    }

    if (eventPaths != null) {
      // If a node wants to become the responder, attempt to transfer.
      wantsResponder = findWantsResponder(state, eventPaths, domEvent, responderEvent)
      if (wantsResponder != null) {
        // Sets responder if none exists, or negotates with existing responder.
        attemptTransfer(state, responderEvent, wantsResponder)
        wasNegotiated = true
      }
    }
  }

  // If there is now a responder, invoke its callbacks for the lifecycle of the gesture.
  if (state.currentResponder.id != null && state.currentResponder.node != null) {
    const { id, node } = state.currentResponder
    const config = getResponderConfig(state, id)

    responderEvent.bubbles = false
    responderEvent.cancelable = false
    responderEvent.currentTarget = node

    // Start
    if (isStartEvent) {
      dispatchDirect(config, 'onResponderStart', responderEvent)
    }
    // Move
    else if (isMoveEvent) {
      dispatchDirect(config, 'onResponderMove', responderEvent)
    } else {
      const isTerminateEvent =
        isCancelish(eventType) ||
        // native context menu
        eventType === CONTEXT_MENU ||
        // window blur
        (eventType === BLUR && eventTarget === doc.defaultView) ||
        // responder (or ancestors) blur
        (eventType === BLUR &&
          eventTarget.contains(node) &&
          domEvent.relatedTarget !== node) ||
        // native scroll without using a pointer
        (isScrollEvent && state.trackedTouchCount === 0) ||
        // native scroll on node that is parent of the responder (allow siblings to scroll)
        (isScrollEvent && eventTarget.contains(node) && eventTarget !== node) ||
        // native select/selectionchange on node
        (isSelectionChangeEvent && hasValidSelection(domEvent))

      const isReleaseEvent =
        isEndEvent && !isTerminateEvent && !hasTargetTouches(node, domEvent.touches)

      // End
      if (isEndEvent) {
        dispatchDirect(config, 'onResponderEnd', responderEvent)
      }
      // Release
      if (isReleaseEvent) {
        dispatchDirect(config, 'onResponderRelease', responderEvent)
        state.currentResponder = emptyResponder
      }
      // Terminate
      if (isTerminateEvent) {
        let shouldTerminate = true

        // Responders can still avoid termination but only for these events.
        if (
          eventType === CONTEXT_MENU ||
          eventType === SCROLL ||
          eventType === SELECTION_CHANGE
        ) {
          // Only call this function is it wasn't already called during negotiation.
          if (wasNegotiated) {
            shouldTerminate = false
          } else {
            shouldTerminate =
              dispatchDirect(config, 'onResponderTerminationRequest', responderEvent) !==
              false
          }
        }

        if (shouldTerminate) {
          dispatchDirect(config, 'onResponderTerminate', responderEvent)
          state.currentResponder = emptyResponder
          state.isEmulatingMouseEvents = false
          state.trackedTouchCount = 0
        }
      }
    }
  }
}

/**
 * Walk the event path to/from the target node. At each node, stop and call the
 * relevant "shouldSet" functions for the given event type. If any of those functions
 * call "stopPropagation" on the event, stop searching for a responder.
 */
function findWantsResponder(
  state: ResponderState,
  eventPaths: ResponderPaths,
  domEvent: Event,
  responderEvent: ResponderEvent
) {
  const shouldSetCallbacks = shouldSetResponderEvents[domEvent.type]

  if (shouldSetCallbacks != null) {
    const { idPath, nodePath } = eventPaths

    const shouldSetCallbackCaptureName = shouldSetCallbacks[0]
    const shouldSetCallbackBubbleName = shouldSetCallbacks[1]
    const { bubbles } = shouldSetCallbacks[2]

    const check = (id: PathId, node: EventTarget, callbackName: NegotiationHandler) => {
      const config = getResponderConfig(state, id)
      const shouldSetCallback = config[callbackName]
      if (shouldSetCallback != null) {
        responderEvent.currentTarget = node
        if (shouldSetCallback(responderEvent) === true) {
          // Start the path from the potential responder
          const prunedIdPath = idPath.slice(idPath.indexOf(id))
          return { id, node, idPath: prunedIdPath }
        }
      }
    }

    // capture
    for (let i = idPath.length - 1; i >= 0; i--) {
      const id = idPath[i]
      const node = nodePath[i]
      const result = check(id, node, shouldSetCallbackCaptureName)
      if (result != null) {
        return result
      }
      if (responderEvent.isPropagationStopped() === true) {
        return
      }
    }

    // bubble
    if (bubbles) {
      for (let i = 0; i < idPath.length; i++) {
        const id = idPath[i]
        const node = nodePath[i]
        const result = check(id, node, shouldSetCallbackBubbleName)
        if (result != null) {
          return result
        }
        if (responderEvent.isPropagationStopped() === true) {
          return
        }
      }
    } else {
      for (let i = 0; i < nodePath.length && domEvent.target === nodePath[i]; i++) {
        const result = check(idPath[i], nodePath[i], shouldSetCallbackBubbleName)
        if (result || responderEvent.isPropagationStopped()) return result
      }
    }
  }
}

/**
 * Attempt to transfer the responder.
 */
function attemptTransfer(
  state: ResponderState,
  responderEvent: ResponderEvent,
  wantsResponder: ActiveResponderInstance
) {
  const { id: currentId, node: currentNode } = state.currentResponder
  const { id, node } = wantsResponder

  const requested = getResponderConfig(state, id)
  responderEvent.bubbles = false
  responderEvent.cancelable = false
  responderEvent.currentTarget = node

  if (currentId != null) {
    const current = getResponderConfig(state, currentId)
    if (
      dispatchDirect(
        current,
        'onResponderTerminationRequest',
        responderEvent,
        currentNode
      ) === false
    ) {
      dispatchDirect(requested, 'onResponderReject', responderEvent, node)
      return
    }
    dispatchDirect(current, 'onResponderTerminate', responderEvent, currentNode)
  }
  dispatchDirect(requested, 'onResponderGrant', responderEvent, node)
  state.currentResponder = wantsResponder
}

/* ------------ PUBLIC API ------------ */

/**
 * Attach Listeners
 *
 * Use native events as ReactDOM doesn't have a non-plugin API to implement
 * this system.
 */
const documentEventsCapturePhase = [BLUR, SCROLL]
const documentEventsBubblePhase = [
  // mouse
  MOUSE_DOWN,
  MOUSE_MOVE,
  MOUSE_UP,
  MOUSE_CANCEL,
  // touch
  TOUCH_START,
  TOUCH_MOVE,
  TOUCH_END,
  TOUCH_CANCEL,
  // other
  CONTEXT_MENU,
  SELECT,
  SELECTION_CHANGE,
]

function listen(doc: Document, method: 'addEventListener' | 'removeEventListener') {
  doc.defaultView?.[method](BLUR, eventListener)
  for (const type of documentEventsBubblePhase) {
    const cancelable = type === TOUCH_START || type === TOUCH_MOVE
    if (cancelable) {
      const options = { passive: false, capture: false }
      doc[method](type, eventListener, options)
    } else doc[method](type, eventListener)
  }
  for (const type of documentEventsCapturePhase) doc[method](type, eventListener, true)
}

function defaultDocument() {
  return typeof document !== 'undefined' ? document : undefined
}

/**
 * Register a node or update its handlers without interrupting a gesture.
 */
export function addNode(id: ResponderId, node: any, config: ResponderConfig) {
  const doc = node.ownerDocument ?? defaultDocument()
  if (!doc) return
  const state = systemFor(doc)
  if (state.responderListenersMap.size === 0) listen(doc, 'addEventListener')
  setResponderId(node, id)
  state.responderListenersMap.set(id, config)
}

export function removeNode(id: ResponderId, node: any) {
  const doc = node.ownerDocument ?? defaultDocument()
  if (!doc) return
  const state = systemFor(doc)
  if (state.currentResponder.id === id || state.responderListenersMap.size === 1) {
    terminateResponder(doc)
  }
  setResponderId(node, null, id)
  state.responderListenersMap.delete(id)
  if (state.responderListenersMap.size === 0) {
    listen(doc, 'removeEventListener')
    state.responderTouchHistoryStore = new ResponderTouchHistoryStore()
  }
}

/**
 * Allow the current responder to be terminated from within components to support
 * more complex requirements, such as use with other React libraries for working
 * with scroll views, input views, etc.
 */
function terminateResponder(doc?: Document) {
  doc ??= defaultDocument()
  if (!doc) return
  const state = systemFor(doc)
  const { id, node } = state.currentResponder
  if (id != null && node != null) {
    const { onResponderTerminate } = getResponderConfig(state, id)
    if (onResponderTerminate != null) {
      const event = createResponderEvent({}, state.responderTouchHistoryStore)
      event.currentTarget = node
      onResponderTerminate(event)
    }
    state.currentResponder = emptyResponder
  }
  state.isEmulatingMouseEvents = false
  state.trackedTouchCount = 0
}

/**
 * Allow unit tests to inspect the current responder in the system.
 * FOR TESTING ONLY.
 */
export function getResponderNode(doc?: Document): any {
  doc ??= defaultDocument()
  return doc ? systemFor(doc).currentResponder.node : null
}
