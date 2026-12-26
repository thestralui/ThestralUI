/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, test } from 'vitest'
import { UIManager } from '..'

function createStyledNode(): HTMLDivElement
function createStyledNode<T extends keyof HTMLElementTagNameMap>(
  name: T,
  style?: Partial<CSSStyleDeclaration>
): HTMLElementTagNameMap[T]
function createStyledNode(
  name: keyof HTMLElementTagNameMap = 'div',
  style: Partial<CSSStyleDeclaration> = {}
) {
  const root = document.createElement(name)
  Object.assign(root.style, style)
  return root
}

const componentStub = {
  _reactInternalInstance: {
    _currentElement: { _owner: {} },
    _debugID: 1,
  },
}

// The upstream suite also checks updateView, which is not part of the
// declared web manager. Verify that capability before invoking it.
function updateView(
  node: HTMLElement,
  props: Record<string, unknown>,
  component?: typeof componentStub
) {
  if (!('updateView' in UIManager) || typeof UIManager.updateView !== 'function') {
    throw new TypeError('UIManager.updateView is unavailable')
  }
  UIManager.updateView(node, props, component)
}

describe('apis/UIManager', () => {
  describe('focus', () => {
    test('sets tabIndex="-1" on elements not programmatically focusable by default', () => {
      const node = createStyledNode()
      UIManager.focus(node)
      expect(node.getAttribute('tabIndex')).toEqual('-1')
    })

    test('doesn\'t set tabIndex="-1" on elements with an existing tabIndex', () => {
      const node = createStyledNode()
      node.tabIndex = 0
      UIManager.focus(node)
      expect(node.getAttribute('tabIndex')).toEqual('0')
    })

    test('doesn\'t set tabIndex="-1" on elements focusable by default', () => {
      ;(['a', 'input', 'select', 'textarea'] as const).forEach((name) => {
        const node = createStyledNode(name)
        UIManager.focus(node)
        expect(node.getAttribute('tabIndex')).toBeNull()
      })
    })
  })

  describe('updateView', () => {
    test('supports className alias for class', () => {
      const node = createStyledNode()
      const props = { className: 'extra' }
      updateView(node, props, componentStub)
      expect(node.getAttribute('class')).toEqual('extra')
    })

    test('adds correct DOM styles to existing style', () => {
      const node = createStyledNode('div', { color: 'red' })
      const props = { style: { marginTop: 0, marginBottom: 0, opacity: 0 } }
      updateView(node, props, componentStub)
      expect(node.getAttribute('style')).toEqual(
        'color: red; margin-top: 0px; margin-bottom: 0px; opacity: 0;'
      )
    })

    test('replaces input and textarea text', () => {
      const node = createStyledNode('textarea')
      node.value = 'initial'
      const textProp = { text: 'expected-text' }
      const valueProp = { value: 'expected-value' }

      updateView(node, textProp)
      expect(node.value).toEqual('expected-text')

      updateView(node, valueProp)
      expect(node.value).toEqual('expected-value')
    })

    test('sets other attribute values', () => {
      const node = createStyledNode()
      const props = { 'aria-level': '4', 'data-of-type': 'string' }
      updateView(node, props)
      expect(node.getAttribute('aria-level')).toEqual('4')
      expect(node.getAttribute('data-of-type')).toEqual('string')
    })
  })
})
