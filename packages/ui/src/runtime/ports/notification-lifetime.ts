export let observeNotification: (
  handle: unknown,
  onClose: () => void
) => (closed: boolean) => void

export function bindNotificationLifetime(host: {
  observeNotification: typeof observeNotification
}) {
  ;({ observeNotification } = host)
}
