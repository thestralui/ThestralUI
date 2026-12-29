/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createEventTarget, mounted } from '../../__tests__/domEvents'
import * as React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import * as ReactDOMServer from 'react-dom/server'
import { act } from '@testing-library/react'

import { createEventHandle } from '../../../../../input/createEventHandle/index'

describe('create-event-handle', () => {
  let root: Root
  let rootNode: HTMLDivElement

  beforeEach(() => {
    rootNode = document.createElement('div')
    document.body.appendChild(rootNode)
    root = createRoot(rootNode)
  })

  afterEach(() => {
    act(() => root.unmount())
    document.body.removeChild(rootNode)
  })

  test('can render correctly using ReactDOMServer', () => {
    const listener = vi.fn()
    const targetRef = React.createRef<HTMLDivElement>()
    const addClickListener = createEventHandle('click')

    function Component() {
      React.useEffect(() => {
        return addClickListener(mounted(targetRef.current), listener)
      })
      return <div ref={targetRef} />
    }

    const output = ReactDOMServer.renderToString(<Component />)
    expect(output).toBe('<div></div>')
  })

  describe('createEventTarget()', () => {
    test('event dispatched on target', () => {
      const listener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')

      function Component() {
        React.useEffect(() => {
          return addClickListener(mounted(targetRef.current), listener)
        })
        return <div ref={targetRef} />
      }

      act(() => {
        root.render(<Component />)
      })

      const target = createEventTarget(targetRef.current)

      act(() => {
        target.click()
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('event dispatched on parent', () => {
      const listener = vi.fn()
      const listenerCapture = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const parentRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')
      const addClickCaptureListener = createEventHandle('click', {
        capture: true,
      })

      function Component() {
        React.useEffect(() => {
          const removeClickListener = addClickListener(
            mounted(targetRef.current),
            listener
          )
          const removeClickCaptureListener = addClickCaptureListener(
            mounted(targetRef.current),
            listenerCapture
          )
          return () => {
            removeClickListener()
            removeClickCaptureListener()
          }
        })
        return (
          <div ref={parentRef}>
            <div ref={targetRef} />
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const parent = createEventTarget(parentRef.current)

      act(() => {
        parent.click()
      })

      expect(listener).toHaveBeenCalledTimes(0)
      expect(listenerCapture).toHaveBeenCalledTimes(0)
    })

    test('event dispatched on child', () => {
      const log: string[] = []
      const listener = vi.fn(() => {
        log.push('bubble')
      })
      const listenerCapture = vi.fn(() => {
        log.push('capture')
      })
      const targetRef = React.createRef<HTMLDivElement>()
      const childRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')
      const addClickCaptureListener = createEventHandle('click', {
        capture: true,
      })

      function Component() {
        React.useEffect(() => {
          const removeClickListener = addClickListener(
            mounted(targetRef.current),
            listener
          )
          const removeClickCaptureListener = addClickCaptureListener(
            mounted(targetRef.current),
            listenerCapture
          )
          return () => {
            removeClickListener()
            removeClickCaptureListener()
          }
        })
        return (
          <div ref={targetRef}>
            <div ref={childRef} />
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const child = createEventTarget(childRef.current)

      act(() => {
        child.click()
      })

      expect(listenerCapture).toHaveBeenCalledTimes(1)
      expect(listener).toHaveBeenCalledTimes(1)
      expect(log).toEqual(['capture', 'bubble'])
    })

    test('event dispatched on text node', () => {
      const listener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const childRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')

      function Component() {
        React.useEffect(() => {
          return addClickListener(mounted(targetRef.current), listener)
        })
        return (
          <div ref={targetRef}>
            <div ref={childRef}>text</div>
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const text = createEventTarget(mounted(childRef.current).firstChild)

      act(() => {
        text.click()
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('listener can be attached to document', () => {
      const listener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')

      function Component({ target }: { target: EventTarget }) {
        React.useEffect(() => {
          return addClickListener(target, listener)
        })
        return <div ref={targetRef} />
      }

      act(() => {
        root.render(<Component target={document} />)
      })
      const target = createEventTarget(targetRef.current)
      act(() => {
        target.click()
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('listener can be attached to window ', () => {
      const listener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')

      function Component({ target }: { target: EventTarget }) {
        React.useEffect(() => {
          return addClickListener(target, listener)
        })
        return <div ref={targetRef} />
      }

      act(() => {
        root.render(<Component target={window} />)
      })
      const target = createEventTarget(targetRef.current)
      act(() => {
        target.click()
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('custom event dispatched on target', () => {
      const listener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const addMagicEventListener = createEventHandle('magic-event')

      function Component() {
        React.useEffect(() => {
          return addMagicEventListener(mounted(targetRef.current), listener)
        })
        return <div ref={targetRef} />
      }

      act(() => {
        root.render(<Component />)
      })

      act(() => {
        const event = new CustomEvent('magic-event', { bubbles: true })
        mounted(targetRef.current).dispatchEvent(event)
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('listeners can be set on multiple targets simultaneously', () => {
      const log: [string, string][] = []
      const targetRef = React.createRef<HTMLDivElement>()
      const parentRef = React.createRef<HTMLDivElement>()
      const childRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')
      const addClickCaptureListener = createEventHandle('click', {
        capture: true,
      })
      const listener = vi.fn((e: MouseEvent & { currentTarget: HTMLElement }) => {
        log.push(['bubble', e.currentTarget.id])
      })
      const listenerCapture = vi.fn((e: MouseEvent & { currentTarget: HTMLElement }) => {
        log.push(['capture', e.currentTarget.id])
      })

      function Component() {
        React.useEffect(() => {
          // the same event handle is used to set listeners on different targets
          addClickListener(mounted(targetRef.current), listener)
          addClickListener(mounted(parentRef.current), listener)
          addClickCaptureListener(mounted(targetRef.current), listenerCapture)
          addClickCaptureListener(mounted(parentRef.current), listenerCapture)
        })
        return (
          <div id="parent" ref={parentRef}>
            <div id="target" ref={targetRef}>
              <div ref={childRef} />
            </div>
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const child = createEventTarget(childRef.current)

      act(() => {
        child.click()
      })

      expect(listenerCapture).toHaveBeenCalledTimes(2)
      expect(listener).toHaveBeenCalledTimes(2)
      expect(log).toEqual([
        ['capture', 'parent'],
        ['capture', 'target'],
        ['bubble', 'target'],
        ['bubble', 'parent'],
      ])
    })

    test('listeners are specific to each event handle', () => {
      const log: [string, string][] = []
      const targetRef = React.createRef<HTMLDivElement>()
      const childRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')
      const addClickAltListener = createEventHandle('click')
      const addClickCaptureListener = createEventHandle('click', {
        capture: true,
      })
      const addClickCaptureAltListener = createEventHandle('click', {
        capture: true,
      })
      const listener = vi.fn((_e) => {
        log.push(['bubble', 'target'])
      })
      const listenerAlt = vi.fn((_e) => {
        log.push(['bubble', 'target-alt'])
      })
      const listenerCapture = vi.fn((_e) => {
        log.push(['capture', 'target'])
      })
      const listenerCaptureAlt = vi.fn((_e) => {
        log.push(['capture', 'target-alt'])
      })

      function Component() {
        React.useEffect(() => {
          addClickListener(mounted(targetRef.current), listener)
          addClickAltListener(mounted(targetRef.current), listenerAlt)
          addClickCaptureListener(mounted(targetRef.current), listenerCapture)
          addClickCaptureAltListener(mounted(targetRef.current), listenerCaptureAlt)
        })
        return (
          <div id="target" ref={targetRef}>
            <div ref={childRef} />
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const child = createEventTarget(childRef.current)

      act(() => {
        child.click()
      })

      expect(listenerCapture).toHaveBeenCalledTimes(1)
      expect(listenerCaptureAlt).toHaveBeenCalledTimes(1)
      expect(listener).toHaveBeenCalledTimes(1)
      expect(listenerAlt).toHaveBeenCalledTimes(1)
      expect(log).toEqual([
        ['capture', 'target'],
        ['capture', 'target-alt'],
        ['bubble', 'target'],
        ['bubble', 'target-alt'],
      ])
    })
  })

  describe('stopPropagation and stopImmediatePropagation', () => {
    test('stopPropagation works as expected', () => {
      const childListener = vi.fn((e: MouseEvent) => {
        e.stopPropagation()
      })
      const targetListener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const childRef = React.createRef<HTMLDivElement>()
      const addClickListener = createEventHandle('click')

      function Component() {
        React.useEffect(() => {
          addClickListener(mounted(childRef.current), childListener)
          addClickListener(mounted(targetRef.current), targetListener)
        })
        return (
          <div ref={targetRef}>
            <div ref={childRef} />
          </div>
        )
      }

      act(() => {
        root.render(<Component />)
      })

      const child = createEventTarget(childRef.current)

      act(() => {
        child.click()
      })

      expect(childListener).toHaveBeenCalledTimes(1)
      expect(targetListener).toHaveBeenCalledTimes(0)
    })

    test('stopImmediatePropagation works as expected', () => {
      const firstListener = vi.fn((e: MouseEvent) => {
        e.stopImmediatePropagation()
      })
      const secondListener = vi.fn()
      const targetRef = React.createRef<HTMLDivElement>()
      const addFirstClickListener = createEventHandle('click')
      const addSecondClickListener = createEventHandle('click')

      function Component() {
        React.useEffect(() => {
          addFirstClickListener(mounted(targetRef.current), firstListener)
          addSecondClickListener(mounted(targetRef.current), secondListener)
        })
        return <div ref={targetRef} />
      }

      act(() => {
        root.render(<Component />)
      })

      const target = createEventTarget(targetRef.current)

      act(() => {
        target.click()
      })

      expect(firstListener).toHaveBeenCalledTimes(1)
      expect(secondListener).toHaveBeenCalledTimes(0)
    })
  })
})
