/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import { getIdleCallbacks } from '../browserCapabilities'
import { canUseDOM } from '../canUseDOM'

const _requestIdleCallback = function (cb: Function, _options?: object) {
  return setTimeout(() => {
    const start = Date.now()
    cb({
      didTimeout: false,
      timeRemaining() {
        return Math.max(0, 50 - (Date.now() - start))
      },
    })
  }, 1)
}

const _cancelIdleCallback = function (
  id: number | ReturnType<typeof _requestIdleCallback>
) {
  clearTimeout(id)
}

const idle = canUseDOM ? getIdleCallbacks() : undefined

export const requestIdleCallback = idle ? idle.request : _requestIdleCallback
export const cancelIdleCallback = idle ? idle.cancel : _cancelIdleCallback
