import type { PortalBinding } from '../../../../contracts/src/overlay/portal'

const fillHost = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }

export function createOnePortal(): PortalBinding {
  const { Portal, PortalHost } = require('one').One.UI
  // One preserves context without a provider and always lays out against the host.
  return {
    Portal,
    PortalHost: ({ name }) => <PortalHost name={name} style={fillHost} />,
    PortalProvider: ({ children }) => <>{children}</>,
    preservesContext: true,
  }
}
