'use client'

import React from 'react'

/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 *
 * @format
 */

import { PressResponder } from './PressResponder'

// todo
export type PressResponderConfig = any

export function usePressEvents(_: unknown, config: PressResponderConfig = {}) {
  const pressResponderRef = React.useRef<any>(null)

  if (pressResponderRef.current == null) {
    pressResponderRef.current = new PressResponder(config)
  }

  const pressResponder = pressResponderRef.current // Re-configure to use the current node and configuration.

  React.useLayoutEffect(() => {
    pressResponder.configure(config)
  }, [config, pressResponder])

  React.useLayoutEffect(() => {
    return () => {
      pressResponder.reset()
    }
  }, [pressResponder])
  React.useDebugValue(config)
  return pressResponder.getEventHandlers()
}
