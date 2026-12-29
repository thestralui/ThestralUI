/**
 * Copyright (c) Nicolas Gallagher
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as React from 'react'

import * as ResponderSystem from './ResponderSystem'

export * from './utils'

const emptyObject = {}

type Registration = { id: string; node: any }

function getResponderDebugValue(ref: React.RefObject<Registration | null>) {
  return {
    isResponder:
      !!ref.current &&
      ref.current.node ===
        ResponderSystem.getResponderNode(ref.current.node.ownerDocument),
  }
}

function unregister(registration: React.RefObject<Registration | null>) {
  if (!registration.current) return
  const { id, node } = registration.current
  registration.current = null
  ResponderSystem.removeNode(id, node)
}

export function useResponderEvents(
  hostRef: any,
  configIn: ResponderSystem.ResponderConfig = emptyObject
) {
  const config = getResponderConfigIfDefined(configIn)
  const registration = React.useRef<Registration | null>(null)

  React.useLayoutEffect(() => {
    const host = hostRef?.current
    // Links expose a URL hostname through .host; only unwrap an actual host element.
    const node = config !== emptyObject && (host?.host?.nodeType === 1 ? host.host : host)
    if (registration.current?.node !== node) unregister(registration)
    if (!node) return
    const current = (registration.current ??= { id: String(Math.random()), node })
    ResponderSystem.addNode(current.id, node, config)
  }, [config, hostRef])
  React.useLayoutEffect(() => () => unregister(registration), [])

  React.useDebugValue(
    registration,
    process.env.NODE_ENV === 'production' ? undefined : getResponderDebugValue
  )
  React.useDebugValue(config)
}

const responderCallbacks = [
  'onMoveShouldSetResponder',
  'onMoveShouldSetResponderCapture',
  'onResponderEnd',
  'onResponderGrant',
  'onResponderMove',
  'onResponderReject',
  'onResponderRelease',
  'onResponderStart',
  'onResponderTerminate',
  'onResponderTerminationRequest',
  'onScrollShouldSetResponder',
  'onScrollShouldSetResponderCapture',
  'onSelectionChangeShouldSetResponder',
  'onSelectionChangeShouldSetResponderCapture',
  'onStartShouldSetResponder',
  'onStartShouldSetResponderCapture',
] as const

export function getResponderConfigIfDefined(
  props: ResponderSystem.ResponderConfig
): ResponderSystem.ResponderConfig {
  if (props === emptyObject) return emptyObject
  const config: Record<
    string,
    ResponderSystem.ResponderConfig[keyof ResponderSystem.ResponderConfig]
  > = {}
  let enabled = false
  for (const name of responderCallbacks) {
    const handler = props[name]
    config[name] = handler
    if (handler) enabled = true
  }
  return enabled ? config : emptyObject
}
