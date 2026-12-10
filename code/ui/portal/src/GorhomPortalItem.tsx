import { formatDiagnostic, ThestralUIRoot, useThemeName } from '@thestralui/web'
import { useCallback, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { allPortalHosts, portalListeners } from './constants'
import type { PortalItemProps } from './types'

export const GorhomPortalItem = (props: PortalItemProps) => {
  const theme = useThemeName()

  if (process.env.NODE_ENV === 'development') {
    if (!props.hostName && !props.passThrough) {
      console.warn(
        formatDiagnostic(
          'THESTRALUI_PORTAL_HOST',
          'GorhomPortalItem',
          'hostName is required when passThrough is false',
          'Set hostName or enable passThrough',
          'hostName,passThrough',
          { hostName: props.hostName, passThrough: props.passThrough }
        )
      )
    }
  }

  const hostName = props.passThrough ? undefined : props.hostName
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
    [hostName]
  )
  const getHost = useCallback(
    () => (hostName ? allPortalHosts.get(hostName) : undefined),
    [hostName]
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
    <ThestralUIRoot theme={theme}>{props.children}</ThestralUIRoot>,
    actualNode
  )
}
