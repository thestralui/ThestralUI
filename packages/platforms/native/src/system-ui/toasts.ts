import type { MaterialToasts } from '../../../../contracts/src/system-ui/toasts'
import type { Presentations } from '../../../../contracts/src/system-ui/presentations'

type Notice = Omit<Parameters<MaterialToasts['showToast']>[0], 'id'> & {
  id: string | number
}

function bridgeId(id: string | number) {
  // Keep numeric ids distinct from the strings spelling those same numbers.
  if (typeof id === 'string' && (id.startsWith('#') || String(Number(id)) === id)) {
    return '#' + id
  }
  return String(id)
}

export function materialToast(host: MaterialToasts, notice: Notice) {
  const id = bridgeId(notice.id)
  return {
    close: () => host.dismissToast(id),
    show: () =>
      host.showToast({
        ...notice,
        id,
        // Snackbar.LENGTH_INDEFINITE. Infinity cannot cross an integer bridge.
        duration: Number.isFinite(notice.duration) ? notice.duration : -2,
      }),
  }
}

export function actionToast(
  host: Pick<Presentations, 'alert' | 'dismissAlert'>,
  {
    id,
    title,
    description,
    action,
    cancel,
  }: Omit<Notice, 'id' | 'duration'> & { id: string }
) {
  const actions: { id: string; title: string; role?: 'cancel' }[] = []
  if (cancel != null) actions.push({ id: 'cancel', title: cancel, role: 'cancel' })
  if (action != null) actions.push({ id: 'action', title: action })
  return {
    close: () => void host.dismissAlert(id),
    show: () => host.alert({ id, title, message: description || undefined, actions }),
  }
}
