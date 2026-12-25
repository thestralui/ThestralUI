import { resolveControl, MessageProvider, useMessages } from '@thestralui/core'
import { isTeleportEnabled, PortalHost, PortalItem } from '@thestralui/portal'
import React from 'react'

export function useAdaptContent(
  children: React.ReactNode,
  name: string | undefined,
  active: boolean
) {
  const messages = useMessages()
  const destination = React.useMemo(
    () => <MessageProvider messages={messages}>{children}</MessageProvider>,
    [messages, children]
  )
  const host = React.useMemo(() => (name ? <PortalHost name={name} /> : null), [name])
  // Keep the React child under its original providers and error boundary.
  // Linked hosts move only the native view, even without Teleport.
  const linked = resolveControl('Portal')
  if (
    name &&
    !isTeleportEnabled() &&
    linked.kind === 'native' &&
    linked.view === 'PortalRelayView'
  ) {
    return {
      inline: (
        <PortalItem hostName={name} passThrough={!active}>
          {children}
        </PortalItem>
      ),
      destination: host,
    }
  }
  // Older native binaries can still carry the catalog through the live slot.
  if (!name || !isTeleportEnabled() || !('__thestralui_teleport' in globalThis)) {
    return { inline: active ? null : children, destination }
  }
  const source = name + '-inline'
  return {
    inline: (
      <>
        <PortalHost name={source} />
        <PortalItem hostName={active ? name : source}>{children}</PortalItem>
      </>
    ),
    destination: host,
  }
}
