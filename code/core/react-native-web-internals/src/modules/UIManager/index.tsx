/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */

import {
  measure,
  measureInWindow,
  type MeasureCb,
  type MeasureInWindowCb,
} from '@thestralui/use-element-layout'
import { setValueForStyles } from '../setValueForStyles'
import type { StyleValue } from '../setValueForStyles/dangerousStyleValue'

const focusableElements = new Set(['A', 'INPUT', 'SELECT', 'TEXTAREA'])

// DOM nodes may come from a different window.
function isElement(node: object | null): node is Element {
  return node != null && 'nodeType' in node && node.nodeType === 1
}

function isOffsetParent(node: Element | null): node is HTMLElement {
  return isElement(node) && 'offsetLeft' in node
}

// RNW measures pre-transform layout, including each offset parent's border and scroll.
function getRect(node: HTMLElement) {
  let left = node.offsetLeft
  let top = node.offsetTop
  let parent = node.offsetParent
  while (isOffsetParent(parent)) {
    left += parent.offsetLeft + parent.clientLeft - parent.scrollLeft
    top += parent.offsetTop + parent.clientTop - parent.scrollTop
    parent = parent.offsetParent
  }
  const view = node.ownerDocument.defaultView
  return {
    width: node.offsetWidth,
    height: node.offsetHeight,
    left: left - (view?.scrollX ?? 0),
    top: top - (view?.scrollY ?? 0),
  }
}

export const UIManager = {
  blur(node: object) {
    try {
      if ('blur' in node && typeof node.blur === 'function') node.blur()
    } catch {
      //
    }
  },

  focus(node: object) {
    try {
      if (!('focus' in node) || typeof node.focus !== 'function') return
      // A tabIndex of -1 allows element to be programmatically focused but
      // prevents keyboard focus, so we don't want to set the value on elements
      // that support keyboard focus by default.
      if (
        isElement(node) &&
        node.getAttribute('tabIndex') == null &&
        !focusableElements.has(node.nodeName)
      ) {
        node.setAttribute('tabIndex', '-1')
      }
      node.focus()
    } catch {
      //
    }
  },

  measure(node: HTMLElement, callback: MeasureCb) {
    return measure(node, callback)
  },

  measureInWindow(node: HTMLElement, callback: MeasureInWindowCb) {
    return measureInWindow(node, callback)
  },

  // UIManager takes failure before success, unlike the host's measureLayout method.
  measureLayout(
    node: HTMLElement | null,
    relativeToNativeNode: HTMLElement | null | undefined,
    _onFail: (() => void) | null | undefined,
    onSuccess: MeasureCb
  ): void {
    const relative = relativeToNativeNode ?? node?.parentElement
    if (!node || !relative) return

    setTimeout(() => {
      if (!node.isConnected || !relative.isConnected) return
      const origin = getRect(relative)
      const { left, top, width, height } = getRect(node)
      onSuccess(left - origin.left, top - origin.top, width, height, left, top)
    }, 0)
  },

  updateView(
    node: (HTMLElement | SVGElement) & { value?: unknown },
    props: Record<string, unknown> & { style?: Record<string, StyleValue> | null },
    _component?: unknown
  ) {
    for (const prop of Object.keys(props)) {
      if (prop === 'style') {
        const { style } = props
        if (style) setValueForStyles(node, style)
      } else if (prop === 'text' || prop === 'value') {
        // Native text inputs use "text" to update the current DOM value.
        node.value = props[prop]
      } else {
        node.setAttribute(prop === 'className' ? 'class' : prop, String(props[prop]))
      }
    }
  },

  configureNextLayoutAnimation(_config: unknown, onAnimationDidEnd: () => void) {
    onAnimationDidEnd()
  },

  // mocks
  setLayoutAnimationEnabledExperimental() {},
}
