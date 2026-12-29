import type { MaterialToasts } from '../../../../contracts/src/system-ui/toasts'
import type {
  Presentations,
  DialogResult,
} from '../../../../contracts/src/system-ui/presentations'

type Notice = Omit<Parameters<MaterialToasts['showToast']>[0], 'id'> & {
  id: string | number
}
export function materialToast(
  host: MaterialToasts,
  notice: Notice
): {
  close: () => void
  show: () => Promise<string>
}
export function actionToast(
  host: Pick<Presentations, 'alert' | 'dismissAlert'>,
  notice: Omit<Notice, 'id' | 'duration'> & {
    id: string
  }
): {
  close: () => undefined
  show: () => Promise<DialogResult>
}
