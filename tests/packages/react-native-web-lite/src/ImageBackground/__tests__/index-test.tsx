/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { render } from '@testing-library/react'
import React from 'react'

import Text from '@thestralui/web/rendering/Text/index'
import ImageBackground from '@thestralui/web/rendering/ImageBackground/index'

declare const describe: typeof import('@jest/globals').describe
declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

function findImage(container: HTMLElement) {
  const image = container.firstElementChild?.firstElementChild
  if (!image) throw new Error('Expected a mounted image')
  return image
}

describe('components/ImageBackground', () => {
  test('uses the background label as alternative text and leaves decoration silent', () => {
    const { container, rerender } = render(
      <ImageBackground defaultSource="/cover.jpg" accessibilityLabel="Book cover" />
    )
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('Book cover')
    rerender(<ImageBackground defaultSource="/cover.jpg" />)
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  test.each([undefined, 'Other label'])(
    'preserves accessibilityLabel when aria-label is %s',
    (ariaLabel) => {
      const { container } = render(
        <ImageBackground
          defaultSource="/cover.jpg"
          accessibilityLabel="Book cover"
          aria-label={ariaLabel}
        />
      )
      expect(container.querySelector('img')?.getAttribute('alt')).toBe('Book cover')
    }
  )

  test('uses the web label when accessibilityLabel is absent', () => {
    const { container } = render(
      <ImageBackground defaultSource="/cover.jpg" aria-label="Book cover" />
    )
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('Book cover')
  })

  describe('prop "children"', () => {
    test('render child content', () => {
      const { getByText } = render(
        <ImageBackground>
          <Text>Hello World!</Text>
        </ImageBackground>
      )
      expect(getByText('Hello World!')).toBeDefined()
    })
  })

  describe('prop "imageStyle"', () => {
    test('sets the style of the underlying Image', () => {
      const imageStyle = { width: 40, height: 60 }
      const { container } = render(<ImageBackground imageStyle={imageStyle} />)
      expect(
        findImage(container).getAttribute('style')?.includes('width: 40px; height: 60px;')
      ).toBe(true)
    })
  })

  describe('prop "style"', () => {
    test('sets the style of the container View', () => {
      const style = { margin: 40 }
      const { container } = render(<ImageBackground style={style} />)
      expect(container.firstElementChild?.getAttribute('style')).toEqual(
        'margin: 40px 40px 40px 40px;'
      )
    })
  })
})
