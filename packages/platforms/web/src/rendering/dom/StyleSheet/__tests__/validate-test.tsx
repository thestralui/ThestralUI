/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { validate } from '../../../../../../../../tests/web/stylesheet/validate'

describe('validate', () => {
  beforeAll(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterAll(() => {
    vi.mocked(console.error).mockRestore()
  })
  afterEach(() => {
    vi.mocked(console.error).mockClear()
  })

  test('invalid shortform properties', () => {
    validate({ background: 'red' })
    validate({ font: 'arial' })
    validate({ borderTop: '1px solid red' })
    expect(console.error).toHaveBeenCalled()
  })

  test('valid shortform values', () => {
    validate({ flex: 1 })
    validate({ margin: 10 })
    validate({ margin: 'calc(10 * 1px)' })
    validate({ margin: 'calc(10 * calc(10 * 1px))' })
    expect(console.error).not.toHaveBeenCalled()
  })

  test('invalid shortform multi-values', () => {
    validate({ flex: '1 1 25%' })
    validate({ margin: '10px 20px' })
    validate({ margin: 'calc(10 * 1px) var(--test)' })
    expect(console.error).toHaveBeenCalledTimes(3)
  })

  test('removes only multiple top-level values and reports the invalid property', () => {
    const style = {
      padding: 'var(--gap, calc(1px + 2px))',
      margin: 'var(--x) var(--y)',
    }
    validate(style)
    expect(style).toStrictEqual({ padding: 'var(--gap, calc(1px + 2px))' })
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Invalid style property of "margin". Value is "var(--x) var(--y)" but only single values are supported.'
    )
  })
})
