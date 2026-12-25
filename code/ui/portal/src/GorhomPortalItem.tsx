'use client'

import { useDirection } from '@thestralui/use-direction'
import { ButtonNestingContext } from '@thestralui/stacks'
import { ThestralUIRoot, useThemeName } from '@thestralui/web'
import { useCallback, useContext, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { WebPortalContext } from './portalRoot'
import type { PortalItemProps } from './types'

export const GorhomPortalItem = (props: PortalItemProps) => {
  const direction = useDirection(undefined, null)
  const theme = useThemeName()

  const { allPortalHosts, portalListeners, rootHostName } = useContext(WebPortalContext)
  const hostName = props.passThrough ? undefined : (props.hostName ?? rootHostName)
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!hostName) return () => {}
      const listeners = (portalListeners[hostName] ||= new Set())
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (!listeners.size) delete portalListeners[hostName]
      }
    },
    [hostName, portalListeners]
  )
  const getHost = useCallback(
    () => (hostName ? allPortalHosts.get(hostName) : undefined),
    [hostName, allPortalHosts]
  )
  const node = useSyncExternalStore(subscribe, getHost, () => undefined)

  if (props.passThrough) {
    return props.children
  }

  // Check if node is connected before using it
  const actualNode = node?.isConnected ? node : null

  if (!actualNode) {
    return null
  }

  return createPortal(
    <ThestralUIRoot theme={theme} style={{ direction }}>
      <ButtonNestingContext.Provider value={false}>
        {props.children}
      </ButtonNestingContext.Provider>
    </ThestralUIRoot>,
    actualNode
  )
}
