import { MessageProvider, useMessages } from '@thestralui/core'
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
  // A configured renderer can move the host without moving React ownership.
  // Without it, carry the resolved catalog through the live slot.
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
