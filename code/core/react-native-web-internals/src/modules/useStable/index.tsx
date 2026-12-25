'use client'

/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 */

import * as React from 'react'

export function useStable<T>(getInitialValue: () => T): T {
  const [value] = React.useState(getInitialValue)
  return value
}
