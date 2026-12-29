/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { hostComponent } from '../../rendering/host-component'

const emptyFunction = () => {}

export const StatusBar = hostComponent(
  function StatusBar(): null {
    return null
  },
  {
    setBackgroundColor: emptyFunction,
    setBarStyle: emptyFunction,
    setHidden: emptyFunction,
    setNetworkActivityIndicatorVisible: emptyFunction,
    setTranslucent: emptyFunction,
  }
)

export default StatusBar
