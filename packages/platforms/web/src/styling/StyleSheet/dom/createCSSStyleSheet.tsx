/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 */

'use client'

import { canUseDOM } from '../../../rendering/dom/modules/canUseDOM'

function hasStyleSheet(
  element: HTMLElement
): element is HTMLStyleElement | HTMLLinkElement {
  return 'sheet' in element
}

export function createCSSStyleSheet(
  id: string,
  rootNode?: Document | ShadowRoot,
  textContent?: string
): CSSStyleSheet | null {
  if (canUseDOM) {
    const root = rootNode != null ? rootNode : document
    let element = root.getElementById(id)
    if (element == null) {
      element = document.createElement('style')
      element.setAttribute('id', id)
      if (typeof textContent === 'string') {
        element.appendChild(document.createTextNode(textContent))
      }
      if (root instanceof ShadowRoot) {
        root.insertBefore(element, root.firstChild)
      } else {
        const head = root.head
        if (head) {
          // append fixes remix SSR hydration because react goes in-order and prepend messes up order
          head.appendChild(element)
        }
      }
    }
    return hasStyleSheet(element) ? element.sheet : null
  } else {
    return null
  }
}
