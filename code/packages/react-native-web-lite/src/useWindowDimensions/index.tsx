/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @flow strict-local
 */

import React from 'react'

import type { DisplayMetrics } from '../Dimensions/index'
import { Dimensions } from '../Dimensions/index'

function subscribe(onChange: () => void) {
  return Dimensions.addEventListener('change', onChange).remove
}

function getWindowDimensions() {
  return Dimensions.get('window')
}

export function useWindowDimensions(): DisplayMetrics {
  return React.useSyncExternalStore(subscribe, getWindowDimensions, getWindowDimensions)
}
