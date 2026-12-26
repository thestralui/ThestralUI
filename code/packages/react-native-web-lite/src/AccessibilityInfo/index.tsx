/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import { canUseDOM } from '@thestralui/react-native-web-internals'

function isScreenReaderEnabled(): Promise<unknown> {
  return new Promise((resolve, _reject) => {
    resolve(true)
  })
}

const prefersReducedMotionMedia =
  canUseDOM && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null

function isReduceMotionEnabled(): Promise<unknown> {
  return new Promise((resolve, _reject) => {
    resolve(prefersReducedMotionMedia ? prefersReducedMotionMedia.matches : true)
  })
}

function addChangeListener(fn: (event: MediaQueryListEvent) => void) {
  if (prefersReducedMotionMedia != null) {
    if (prefersReducedMotionMedia.addEventListener != null) {
      prefersReducedMotionMedia.addEventListener('change', fn)
    } else {
      prefersReducedMotionMedia.addListener(fn)
    }
  }
}

function removeChangeListener(fn: (event: MediaQueryListEvent) => void) {
  if (prefersReducedMotionMedia != null) {
    if (prefersReducedMotionMedia.removeEventListener != null) {
      prefersReducedMotionMedia.removeEventListener('change', fn)
    } else {
      prefersReducedMotionMedia.removeListener(fn)
    }
  }
}

const handlers = new WeakMap<Function, (event: MediaQueryListEvent) => void>()

export const AccessibilityInfo = {
  /**
   * Query whether a screen reader is currently enabled.
   *
   * Returns a promise which resolves to a boolean.
   * The result is `true` when a screen reader is enabled and `false` otherwise.
   */
  isScreenReaderEnabled,

  /**
   * Query whether the user prefers reduced motion.
   *
   * Returns a promise which resolves to a boolean.
   * The result is `true` when a screen reader is enabled and `false` otherwise.
   */
  isReduceMotionEnabled,

  /**
   * Deprecated
   */
  fetch: isScreenReaderEnabled,

  /**
   * Add an event handler. Supported events: reduceMotionChanged
   */
  addEventListener: function (eventName: string, handler: Function): any {
    if (eventName === 'reduceMotionChanged') {
      if (!prefersReducedMotionMedia) {
        return
      }
      const listener = (event: MediaQueryListEvent) => {
        handler(event.matches)
      }
      addChangeListener(listener)
      handlers.set(handler, listener)
    }

    return {
      remove: () => AccessibilityInfo.removeEventListener(eventName, handler),
    }
  },

  /**
   * Set accessibility focus to a react component.
   */
  setAccessibilityFocus: function (_reactTag: number): void {},

  /**
   * Post a string to be announced by the screen reader.
   */
  announceForAccessibility: function (_announcement: string): void {},

  /**
   * Remove an event handler.
   */
  removeEventListener: function (eventName: string, handler: Function): void {
    if (eventName === 'reduceMotionChanged') {
      const listener = handlers.get(handler)
      if (!listener || !prefersReducedMotionMedia) {
        return
      }
      removeChangeListener(listener)
      handlers.delete(handler)
    }
    return
  },
}
