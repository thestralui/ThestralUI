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

export type PressResponderConfig = ConstructorParameters<typeof PressResponder>[0]

export function usePressEvents(_: unknown, config: PressResponderConfig = {}): any {
  const [pressResponder] = React.useState(() => new PressResponder(config))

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
