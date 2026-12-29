/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { dimensions } from './dimensions-api'
export type { WindowSize as DisplayMetrics } from '../../../../contracts/src/environment/viewport'

const layout = dimensions(false)
export class Dimensions {
  static get = layout.get
  static set = layout.set
  static addEventListener = layout.addEventListener
  static removeEventListener = layout.removeEventListener
}

export default Dimensions
