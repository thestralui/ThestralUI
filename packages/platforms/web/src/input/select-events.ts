import { getBrowserWindow } from '../environment/browserMedia'

type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function observeSelectPointer(
  trackOpening: (event: MouseEvent) => void,
  mouseUp: (event: MouseEvent) => void
) {
  const doc = getBrowserWindow()!.document
  const events = ['mousedown', 'mousemove', 'mouseup'] as const
  for (const type of events) doc.addEventListener(type, trackOpening, true)
  doc.addEventListener('mouseup', mouseUp)
  return () => {
    for (const type of events) doc.removeEventListener(type, trackOpening, true)
    doc.removeEventListener('mouseup', mouseUp)
  }
}

export function isEditableComboBox(host: unknown) {
  return (host as Target | null)?.matches(
    '[role=combobox]:is(input:not([disabled]):not([type=hidden]), textarea:not([disabled]), [contenteditable]:not([contenteditable=false]))'
  )
}

export function hasSelectFocus(host: Target) {
  return host.matches(':focus')
}

export function focusSelectOption(host: Host) {
  host.focus({ preventScroll: true })
}

export function triggerContains(trigger: unknown, target: unknown) {
  const view = (trigger as Host | null)?.ownerDocument?.defaultView
  return (
    !!view &&
    trigger instanceof view.HTMLElement &&
    target instanceof view.Node &&
    trigger.contains(target)
  )
}

export function restoreTriggerFocus(trigger: unknown) {
  const view = (trigger as Host | null)?.ownerDocument?.defaultView
  if (view && trigger instanceof view.HTMLElement) trigger.focus()
}

export function selectLabelledBy(reference: unknown, id: string | undefined) {
  const trigger =
    (reference as Host | null | undefined) ??
    (id && getBrowserWindow()?.document.getElementById(id))
  return trigger ? trigger.getAttribute('aria-labelledby') || trigger.id : undefined
}

export function focusActiveOption(
  viewport: Host | null,
  fallback: Host | null | undefined
) {
  const item = viewport?.querySelector<Host>('[role="option"][tabindex="0"]') ?? fallback
  item?.focus()
}
