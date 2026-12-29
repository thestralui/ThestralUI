import React from 'react'

export function bindAdaptContent<Messages>(
  useMessages: () => Messages,
  MessageProvider: React.ComponentType<{
    messages: Messages
    children?: React.ReactNode
  }>,
  PortalHost: React.ComponentType<{ name: string }>,
  PortalItem: React.ComponentType<{
    hostName: string
    passThrough?: boolean
    children?: React.ReactNode
  }>,
  placement: () => 'relay' | 'linked' | 'replay'
) {
  return function useAdaptContent(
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
    const mode = placement()
    if (name && mode === 'relay') {
      return {
        inline: (
          <PortalItem hostName={name} passThrough={!active}>
            {children}
          </PortalItem>
        ),
        destination: host,
      }
    }
    if (!name || mode !== 'linked') {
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
}
