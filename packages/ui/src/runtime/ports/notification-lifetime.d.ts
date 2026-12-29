export function observeNotification(
  handle: unknown,
  onClose: () => void
): (closed: boolean) => void
