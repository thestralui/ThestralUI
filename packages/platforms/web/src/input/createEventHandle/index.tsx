/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

'use client'

'use strict'

import { canUseDOM } from '../../rendering/dom/modules/canUseDOM'

type Listener = (e: any) => void
type EventHandle = (target: EventTarget, callback: Listener | null) => () => void

export type EventOptions = {
  capture?: boolean
  passive?: boolean
}

const emptyFunction = () => {}

function supportsPassiveEvents(): boolean {
  let supported = false
  // Check if browser supports event with passive listeners
  // https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#Safely_detecting_option_support
  if (canUseDOM) {
    try {
      const options = {}
      Object.defineProperty(options, 'passive', {
        get() {
          supported = true
          return false
        },
      })
      window.addEventListener('test', emptyFunction, options)
      window.removeEventListener('test', emptyFunction, options)
    } catch {
      // Browsers without event listener options retain the default support flag.
    }
  }
  return supported
}

let canUsePassiveEvents: boolean | undefined

function getOptions(options?: EventOptions | null): EventOptions | boolean {
  if (options == null) {
    return false
  }
  canUsePassiveEvents ??= supportsPassiveEvents()
  return canUsePassiveEvents ? options : Boolean(options.capture)
}

/**
 * Shim generic API compatibility with ReactDOM's synthetic events, without needing the
 * large amount of code ReactDOM uses to do this. Ideally we wouldn't use a synthetic
 * event wrapper at all.
 */
function isPropagationStopped(this: Event) {
  return this.cancelBubble
}
function isDefaultPrevented(this: Event) {
  return this.defaultPrevented
}
function normalizeEvent(event: any) {
  event.nativeEvent = event
  event.persist = emptyFunction
  event.isDefaultPrevented = isDefaultPrevented
  event.isPropagationStopped = isPropagationStopped
  return event
}

/**
 *
 */
export function createEventHandle(
  type: string,
  options?: EventOptions | null
): EventHandle {
  return function (target: EventTarget, listener: Listener | null) {
    if (target == null || typeof target.addEventListener !== 'function') {
      throw new Error('createEventHandle: called on an invalid target.')
    }

    const element = target
    if (listener != null) {
      const opts = getOptions(options)
      const compatListener = (e: Event) => listener(normalizeEvent(e))
      element.addEventListener(type, compatListener, opts)
      return function removeListener() {
        if (element != null) {
          element.removeEventListener(type, compatListener, opts)
        }
      }
    } else {
      return emptyFunction
    }
  }
}
