/**
 * Copyright (c) Nicolas Gallagher
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

const keyName = '__reactResponderId'

export const canUseDOM = !!(
  typeof window !== 'undefined' &&
  window.document &&
  window.document.createElement
)

export const getBoundingClientRect = (node: HTMLElement | null): void | DOMRect => {
  if (!node) return
  if (node.nodeType !== 1) return
  if (node.getBoundingClientRect) {
    return node.getBoundingClientRect()
  }
}

function selectionDocument(domEvent: any): Document {
  // selectionchange also bubbles from input and textarea elements.
  return domEvent.target.ownerDocument ?? domEvent.target
}

function getEventPath(domEvent: any): Array<any> {
  // Use the anchor node as the initial target to reconstruct a path.
  // (We actually only need the first "responder" node in practice.)
  if (domEvent.type === 'selectionchange') {
    const target = selectionDocument(domEvent).getSelection()?.anchorNode
    return composedPathFallback(target)
  }
  const path =
    domEvent.composedPath != null
      ? domEvent.composedPath()
      : composedPathFallback(domEvent.target)
  return path
}

function composedPathFallback(target: any): Array<any> {
  const path: any[] = []
  const body = target?.ownerDocument?.body
  while (target != null && target !== body) {
    path.push(target)
    target = target.parentNode
  }
  return path
}

/**
 * Retrieve the responderId from a host node
 */
function getResponderIds(node: any): Set<string> | undefined {
  return node?.[keyName]
}

/** Multiple hooks can register independent responders on the same host. */
export function setResponderId(node: any, id: any, previousId?: any) {
  if (!node) return
  if (id != null) {
    const ids = (node[keyName] ??= new Set<string>())
    ids.add(id)
  } else {
    const ids = getResponderIds(node)
    ids?.delete(previousId)
    if (!ids?.size) delete node[keyName]
  }
}

/**
 * Filter the event path to contain only the nodes attached to the responder system
 */
export function getResponderPaths(domEvent: any): {
  idPath: Array<number>
  nodePath: Array<any>
} {
  const idPath: any[] = []
  const nodePath: any[] = []
  const eventPath = getEventPath(domEvent)

  for (let i = 0; i < eventPath.length; i++) {
    const node = eventPath[i]
    const ids = getResponderIds(node)
    if (!ids) continue
    for (const id of ids) {
      idPath.push(id)
      nodePath.push(node)
    }
  }
  return { idPath, nodePath }
}

/**
 * Walk the paths and find the first common ancestor
 */
export function getLowestCommonAncestor(pathA: Array<any>, pathB: Array<any>): any {
  let pathALength = pathA.length
  let pathBLength = pathB.length
  if (
    // If either path is empty
    pathALength === 0 ||
    pathBLength === 0 ||
    // If the last elements aren't the same there can't be a common ancestor
    // that is connected to the responder system
    pathA[pathALength - 1] !== pathB[pathBLength - 1]
  ) {
    return null
  }

  let itemA = pathA[0]
  let indexA = 0
  let itemB = pathB[0]
  let indexB = 0

  // If A is deeper, skip indices that can't match.
  if (pathALength - pathBLength > 0) {
    indexA = pathALength - pathBLength
    itemA = pathA[indexA]
    pathALength = pathBLength
  }

  // If B is deeper, skip indices that can't match
  if (pathBLength - pathALength > 0) {
    indexB = pathBLength - pathALength
    itemB = pathB[indexB]
    pathBLength = pathALength
  }

  // Walk in lockstep until a match is found
  let depth = pathALength
  while (depth--) {
    if (itemA === itemB) {
      return itemA
    }
    itemA = pathA[indexA++]
    itemB = pathB[indexB++]
  }
  return null
}

/**
 * Determine whether any of the active touches are within the current responder.
 * This cannot rely on W3C `targetTouches`, as neither IE11 nor Safari implement it.
 */
export function hasTargetTouches(target: any, touches: any): boolean {
  if (!touches || touches.length === 0) {
    return false
  }
  for (let i = 0; i < touches.length; i++) {
    const node = touches[i].target
    if (node != null) {
      if (target.contains(node)) {
        return true
      }
    }
  }
  return false
}

/**
 * Ignore 'selectionchange' events that don't correspond with a person's intent to
 * select text.
 */
export function hasValidSelection(domEvent: any): boolean {
  if (domEvent.type === 'selectionchange') {
    return isSelectionValid(selectionDocument(domEvent))
  }
  return domEvent.type === 'select'
}

/**
 * Events are only valid if the primary button was used without specific modifier keys.
 */
export function isPrimaryPointerDown(domEvent: any): boolean {
  const { altKey, button, buttons, ctrlKey, type } = domEvent
  const isTouch = type === 'touchstart' || type === 'touchmove'
  const isPrimaryMouseDown = type === 'mousedown' && (button === 0 || buttons === 1)
  const isPrimaryMouseMove = type === 'mousemove' && buttons === 1
  const noModifiers = altKey === false && ctrlKey === false

  if (
    isTouch ||
    (isPrimaryMouseDown && noModifiers) ||
    (isPrimaryMouseMove && noModifiers)
  ) {
    return true
  }
  return false
}

export function isSelectionValid(doc?: Document): boolean {
  const owner = doc ?? (typeof document !== 'undefined' ? document : undefined)
  const selection = owner?.getSelection()
  if (!selection) return false
  const string = selection.toString()
  const anchorNode = selection.anchorNode
  const focusNode = selection.focusNode
  const isTextNode =
    (anchorNode && anchorNode.nodeType === 3) || (focusNode && focusNode.nodeType === 3)
  return string.length >= 1 && string !== '\n' && !!isTextNode
}
