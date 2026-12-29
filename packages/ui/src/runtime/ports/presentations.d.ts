import type {
  AlertRequest,
  DialogResult,
} from '../../../../contracts/src/system-ui/presentations'

type DialogHost = {
  dialog(
    request: AlertRequest,
    actionSheet: boolean,
    dark: boolean
  ): Promise<DialogResult>
}
export function windowAlert(
  host: DialogHost,
  request: AlertRequest,
  dark: boolean,
  kind: 'alert' | 'actionSheet'
): () => Promise<DialogResult>
