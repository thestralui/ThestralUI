/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { render } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, test, vi } from 'vitest'

import { mergeRefs } from '..'

describe('modules/mergeRefs', () => {
  test('merges refs of different types', () => {
    const ref = React.createRef<HTMLDivElement>()
    const functionRef = vi.fn()
    const hookRefValue = vi.fn()
    function Component() {
      const hookRef = React.useRef<HTMLDivElement>(null)
      React.useLayoutEffect(() => {
        hookRefValue(hookRef.current)
      }, [])
      return <div ref={mergeRefs(ref, hookRef, functionRef)} />
    }

    render(<Component />)

    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(hookRefValue).toHaveBeenCalledWith(ref.current)
    expect(functionRef).toHaveBeenCalledWith(ref.current)
  })
})
