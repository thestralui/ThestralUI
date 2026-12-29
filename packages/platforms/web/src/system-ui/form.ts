type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function activateSubmitter(node: unknown) {
  const host = node as Host | null
  if (host && 'click' in host) host.click()
}

export function formHost(node: unknown) {
  const view = (node as Host | null)?.ownerDocument?.defaultView
  return view && node instanceof view.HTMLFormElement ? node : null
}

export function requestFormSubmission(
  form: HTMLFormElement
): (submitter?: Host | null) => void {
  return form.ownerDocument.defaultView!.HTMLFormElement.prototype.requestSubmit?.bind(
    form
  )
}

export function focusInvalid(
  control: {
    focus?: () => void
    select?: () => void
    tagName?: string
    closest?: (selector: string) => Target | null
    matches?: (selector: string) => boolean
  } | null
) {
  if (!control?.focus || control.closest?.('[hidden],[inert]')) return false
  control.focus()
  if (control.matches && !control.matches(':focus')) return false
  if (control.tagName === 'INPUT' || control.tagName === 'TEXTAREA') control.select?.()
  return true
}

export function retainsSubmitFocus(
  trigger: unknown,
  requireConnected = false
): trigger is Host {
  const view = (trigger as Host | null)?.ownerDocument?.defaultView
  return (
    !!view &&
    trigger instanceof view.HTMLElement &&
    (!requireConnected || trigger.isConnected) &&
    (trigger.matches(':focus') ||
      trigger.ownerDocument.activeElement === trigger.ownerDocument.body)
  )
}
