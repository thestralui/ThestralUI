/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { fireEvent, render } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import React from 'react'

import ActivityIndicator from '@thestralui/web/rendering/ActivityIndicator/index'

describe('components/ActivityIndicator', () => {
  describe('prop "accessibilityLabel"', () => {
    test('value is set', () => {
      const { container } = render(
        <ActivityIndicator accessibilityLabel="accessibility label" />
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "accessibilityLiveRegion"', () => {
    test('value is set', () => {
      const { container } = render(<ActivityIndicator accessibilityLiveRegion="polite" />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "animating"', () => {
    test('is "true"', () => {
      const { container } = render(<ActivityIndicator animating={true} />)
      expect(container.firstChild).toMatchSnapshot()
    })

    test('is "false"', () => {
      const { container } = render(<ActivityIndicator animating={false} />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  test('prop "color"', () => {
    const { container } = render(<ActivityIndicator color="red" />)
    const svg = container.querySelector('svg')
    expect(svg).toMatchSnapshot()
  })

  describe('prop "dataSet"', () => {
    test('value is set', () => {
      const { container } = render(
        <ActivityIndicator dataSet={{ one: 'one', two: 'two' }} />
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "hidesWhenStopped"', () => {
    test('is "true"', () => {
      const { container } = render(
        <ActivityIndicator animating={false} hidesWhenStopped={true} />
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    test('is "false"', () => {
      const { container } = render(
        <ActivityIndicator animating={false} hidesWhenStopped={false} />
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "nativeID"', () => {
    test('value is set', () => {
      const { container } = render(<ActivityIndicator nativeID="123" />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "onBlur"', () => {
    test('is called', () => {
      const onBlur = vi.fn()
      const ref = React.createRef<HTMLDivElement>()
      render(<ActivityIndicator onBlur={onBlur} ref={ref} />)
      if (!ref.current) throw new Error('Expected a mounted indicator')
      fireEvent.focus(ref.current)
      fireEvent.blur(ref.current, { relatedTarget: document.body })
      fireEvent.focus(document.body, { relatedTarget: ref.current })
      expect(onBlur).toHaveBeenCalled()
    })
  })

  describe('prop "onFocus"', () => {
    test('is called', () => {
      const onFocus = vi.fn()
      const ref = React.createRef<HTMLDivElement>()
      render(<ActivityIndicator onFocus={onFocus} ref={ref} />)
      if (!ref.current) throw new Error('Expected a mounted indicator')
      fireEvent.focus(ref.current)
      expect(onFocus).toHaveBeenCalled()
    })
  })

  describe('prop "ref"', () => {
    test('value is set', () => {
      const ref = vi.fn()
      render(<ActivityIndicator ref={ref} />)
      expect(ref).toHaveBeenCalled()
    })
  })

  describe('prop "size"', () => {
    test('is "large"', () => {
      const { container } = render(<ActivityIndicator size="large" />)
      expect(container.firstChild).toMatchSnapshot()
    })

    test('is a number', () => {
      const { container } = render(<ActivityIndicator size={30} />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "style"', () => {
    test('value is set', () => {
      const { container } = render(<ActivityIndicator style={{ borderWidth: 5 }} />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('prop "testID"', () => {
    test('value is set', () => {
      const { container } = render(<ActivityIndicator testID="123" />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })
})
