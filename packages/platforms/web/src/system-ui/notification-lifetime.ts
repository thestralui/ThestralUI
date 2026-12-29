export function observeNotification(handle: unknown, onClose: () => void) {
  const notification = handle as Notification
  notification.addEventListener('close', onClose)
  return (closed: boolean) => {
    notification.removeEventListener('close', onClose)
    if (!closed) notification.close()
  }
}
