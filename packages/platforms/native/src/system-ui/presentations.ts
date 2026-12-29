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
) {
  const snapshot = {
    ...request,
    actions: request.actions.map((action) => ({ ...action })),
    fields: request.fields?.map((field) => ({ ...field })),
  }
  return async (): Promise<DialogResult> => {
    const result: DialogResult = await host.dialog(snapshot, kind === 'actionSheet', dark)
    if (
      !snapshot.actions.some((action) => action.id === result?.action && !action.disabled)
    )
      return { action: null, values: {} }
    return result
  }
}
