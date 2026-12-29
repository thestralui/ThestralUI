import type { AlertRequest } from '../../../../contracts/src/system-ui/presentations'

type AlertButton = {
  text: string
  style?: 'default' | 'cancel' | 'destructive'
  onPress(): void
}
type Alert = AlertRequest & { id: string; cancelable: boolean }
type Result = { action: string | null }
interface Presenter {
  dismissAlert?(id: string): void
}
interface AlertHosts {
  ThestralPresentation?: Presenter & {
    alert(request: Alert): Promise<Result>
  }
  ThestralMaterial?: Presenter & {
    dialogCancellation?: boolean
    dialog(request: Alert, sheet: boolean, dark: boolean): Promise<Result>
  }
}
type Fallback = {
  alert(
    title: string,
    message: string,
    actions: AlertButton[],
    options: { cancelable: boolean; onDismiss(): void }
  ): void
}

const ids = new WeakMap<Presenter, number>()

export function presentAlert(
  session: { close?: () => void; result?: Promise<unknown> },
  { platform, modules }: { platform: string; modules: AlertHosts },
  moduleName: string | undefined,
  {
    title,
    description,
    actions,
    cancelable,
    dark,
  }: {
    title: string
    description: string
    actions: AlertButton[]
    cancelable: boolean
    dark: boolean
  },
  finish: () => void,
  failed: () => void,
  readFallback: () => Fallback
) {
  // Present from the current UIKit controller so the alert dims the
  // underlying controls, including the button that opened it.
  const uiKit = moduleName === 'ThestralPresentation' ? modules[moduleName] : undefined
  const material = moduleName === 'ThestralMaterial' ? modules[moduleName] : undefined
  // Older binaries cannot lock the Material window. Preserve their Back
  // and outside-tap contract by using RN's native alert for that case.
  const native = uiKit
    ? { presenter: uiKit, show: (request: Alert) => uiKit.alert(request) }
    : material && (cancelable || material.dialogCancellation)
      ? {
          presenter: material,
          show: (request: Alert) => material.dialog(request, false, dark),
        }
      : undefined
  if (native) {
    const { presenter } = native
    const serial = (ids.get(presenter) ?? 0) + 1
    ids.set(presenter, serial)
    const id = `alert-${serial}`
    if (presenter.dismissAlert) session.close = () => void presenter.dismissAlert?.(id)
    const request = {
      id,
      title,
      message: description || undefined,
      cancelable,
      actions: actions.map(({ text, style }, index) => ({
        id: String(index),
        title: text,
        role: style === 'default' ? undefined : style,
      })),
    }
    const result = native.show(request)
    if (session.close) session.result = result
    void result.then(
      (result: { action: string | null }) => {
        const index = request.actions.findIndex(({ id }) => id === result.action)
        if (index === -1) finish()
        else actions[index].onPress()
      },
      () => {
        failed()
        if (process.env.NODE_ENV !== 'production')
          console.warn('AlertDialog could not present a native alert in this window.')
      }
    )
    return
  }
  if (platform === 'android' && actions.length > 1) {
    // RN maps the last button to positive and the penultimate to negative.
    const cancel = actions.findIndex((action) => action.style === 'cancel')
    if (cancel >= 0) {
      const [action] = actions.splice(cancel, 1)
      actions.splice(actions.length - 1, 0, action)
    }
  }
  readFallback().alert(title, description, actions, {
    cancelable,
    onDismiss: finish,
  })
}
