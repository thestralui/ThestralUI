/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createEventTarget, describeWithPointerEvent } from '../../__tests__/domEvents'
import * as React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { act } from '@testing-library/react'

import { testOnly_resetActiveModality } from '../../../../../input/modality/index'
import { useHover } from '../../../../../input/useHover/index'

describeWithPointerEvent('useHover', () => {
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
    testOnly_resetActiveModality()
  })

  describe('contain', () => {
    let onHoverChange: (active: boolean) => void
    let onHoverStart: (event: MouseEvent) => void
    let onHoverUpdate: (event: MouseEvent) => void
    let onHoverEnd: (event: MouseEvent) => void
    let ref: React.RefObject<HTMLDivElement | null>
    let childRef: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverChange = vi.fn()
      onHoverStart = vi.fn()
      onHoverUpdate = vi.fn()
      onHoverEnd = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      childRef = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, {
          onHoverChange,
          onHoverStart,
          onHoverUpdate,
          onHoverEnd,
        })
        useHover(childRef, { contain: true })
        return (
          <div ref={ref}>
            <div ref={childRef} />
          </div>
        )
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('contains the hover gesture', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      const child = createEventTarget(childRef.current)
      act(() => {
        target.pointerover()
        target.pointerout()
        child.pointerover()
      })
      expect(onHoverEnd).toHaveBeenCalled()
      act(() => {
        child.pointerout()
      })
      expect(onHoverStart).toHaveBeenCalled()
    })
  })

  describe('disabled', () => {
    let onHoverChange: (active: boolean) => void
    let onHoverStart: (event: MouseEvent) => void
    let onHoverUpdate: (event: MouseEvent) => void
    let onHoverEnd: (event: MouseEvent) => void
    let ref: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverChange = vi.fn()
      onHoverStart = vi.fn()
      onHoverUpdate = vi.fn()
      onHoverEnd = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, {
          disabled: true,
          onHoverChange,
          onHoverStart,
          onHoverUpdate,
          onHoverEnd,
        })
        return <div ref={ref} />
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('does not call callbacks', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover()
        target.pointerout()
      })
      expect(onHoverChange).not.toHaveBeenCalled()
      expect(onHoverStart).not.toHaveBeenCalled()
      expect(onHoverUpdate).not.toHaveBeenCalled()
      expect(onHoverEnd).not.toHaveBeenCalled()
    })
  })

  describe('onHoverStart', () => {
    let onHoverStart: (event: MouseEvent) => void
    let ref: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverStart = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, { onHoverStart })
        return <div ref={ref} />
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('is called for mouse pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover({ pointerType: 'mouse' })
      })
      expect(onHoverStart).toHaveBeenCalledTimes(1)
    })

    test('is not called for touch pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerdown({ pointerType: 'touch' })
        target.pointerup({ pointerType: 'touch' })
      })
      expect(onHoverStart).not.toHaveBeenCalled()
    })

    test('is called if a mouse pointer is used after a touch pointer', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerdown({ pointerType: 'touch' })
        target.pointerup({ pointerType: 'touch' })
        target.pointerover({ pointerType: 'mouse' })
      })
      expect(onHoverStart).toHaveBeenCalledTimes(1)
    })
  })

  describe('onHoverChange', () => {
    let onHoverChange: (active: boolean) => void
    let ref: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverChange = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, { onHoverChange })
        return <div ref={ref} />
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('is called for mouse pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover()
      })
      expect(onHoverChange).toHaveBeenCalledTimes(1)
      expect(onHoverChange).toHaveBeenCalledWith(true)
      act(() => {
        target.pointerout()
      })
      expect(onHoverChange).toHaveBeenCalledTimes(2)
      expect(onHoverChange).toHaveBeenCalledWith(false)
    })

    test('is not called for touch pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerdown({ pointerType: 'touch' })
        target.pointerup({ pointerType: 'touch' })
      })
      expect(onHoverChange).not.toHaveBeenCalled()
    })
  })

  describe('onHoverEnd', () => {
    let onHoverEnd: (event: MouseEvent) => void
    let ref: React.RefObject<HTMLDivElement | null>
    let childRef: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverEnd = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      childRef = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, { onHoverEnd })
        return (
          <div ref={ref}>
            <div ref={childRef} />
          </div>
        )
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('is called for mouse pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover()
        target.pointerout()
      })
      expect(onHoverEnd).toHaveBeenCalledTimes(1)
    })

    test('is not called for touch pointers', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerdown({ pointerType: 'touch' })
        target.pointerup({ pointerType: 'touch' })
      })
      expect(onHoverEnd).not.toHaveBeenCalled()
    })

    test('is not called when entering children of the target', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      const child = createEventTarget(childRef.current)
      act(() => {
        target.pointerover()
        target.pointerout({ relatedTarget: childRef.current })
        child.pointerover({ relatedTarget: target.node })
      })
      expect(onHoverEnd).not.toHaveBeenCalled()
    })
  })

  describe('onHoverUpdate', () => {
    test('is called after the active pointer moves"', () => {
      const onHoverUpdate = vi.fn()
      const ref = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, { onHoverUpdate })
        return <div ref={ref} />
      }
      act(() => {
        root.render(<Component />)
      })

      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover()
        target.pointerhover({ x: 0, y: 0 })
        target.pointerhover({ x: 1, y: 1 })
      })
      expect(onHoverUpdate).toHaveBeenCalledTimes(2)
    })
  })

  describe('repeat use', () => {
    let onHoverChange: (active: boolean) => void
    let onHoverStart: (event: MouseEvent) => void
    let onHoverUpdate: (event: MouseEvent) => void
    let onHoverEnd: (event: MouseEvent) => void
    let ref: React.RefObject<HTMLDivElement | null>

    const componentInit = () => {
      onHoverChange = vi.fn()
      onHoverStart = vi.fn()
      onHoverUpdate = vi.fn()
      onHoverEnd = vi.fn()
      ref = React.createRef<HTMLDivElement>()
      const Component = () => {
        useHover(ref, {
          onHoverChange,
          onHoverStart,
          onHoverUpdate,
          onHoverEnd,
        })
        return <div ref={ref} />
      }
      act(() => {
        root.render(<Component />)
      })
    }

    test('callbacks are called each time', () => {
      componentInit()
      const target = createEventTarget(ref.current)
      act(() => {
        target.pointerover()
        target.pointerhover({ x: 1, y: 1 })
        target.pointerout()
      })
      expect(onHoverStart).toHaveBeenCalledTimes(1)
      expect(onHoverUpdate).toHaveBeenCalledTimes(1)
      expect(onHoverEnd).toHaveBeenCalledTimes(1)
      expect(onHoverChange).toHaveBeenCalledTimes(2)
      act(() => {
        target.pointerover()
        target.pointerhover({ x: 1, y: 1 })
        target.pointerout()
      })
      expect(onHoverStart).toHaveBeenCalledTimes(2)
      expect(onHoverUpdate).toHaveBeenCalledTimes(2)
      expect(onHoverEnd).toHaveBeenCalledTimes(2)
      expect(onHoverChange).toHaveBeenCalledTimes(4)
    })
  })
})
