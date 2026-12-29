import type { PortalBinding } from '../../../../contracts/src/overlay/portal'

const fillHost = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }

export function createTeleport(): PortalBinding | undefined {
  let vendor
  try {
    vendor = require('react-native-teleport')
  } catch {
    return
  }
  const { Portal, PortalHost, PortalProvider } = vendor ?? {}
  if (!Portal || !PortalHost || !PortalProvider) return
  // Empty hosts collapse absolute children unless the caller requests a full window.
  return {
    Portal,
    PortalHost: ({ name, fill }) => (
      <PortalHost name={name} style={fill ? fillHost : undefined} />
    ),
    PortalProvider,
    preservesContext: true,
  }
}
