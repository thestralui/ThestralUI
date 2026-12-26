/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 *
 */
import * as React from 'react'
import ReactDOM from 'react-dom'
import { canUseDOM } from '@thestralui/react-native-web-internals'

export function ModalPortal({ children }) {
  const [element] = React.useState(() =>
    canUseDOM && document.body ? document.createElement('div') : null
  )

  React.useInsertionEffect(() => {
    if (!element) return
    document.body.appendChild(element)
    return () => element.remove()
  }, [element])

  return element ? ReactDOM.createPortal(children, element) : null
}
