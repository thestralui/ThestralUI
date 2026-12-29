import { getDocumentWindow } from '../rendering/document/response'

type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function fieldValue(event: { currentTarget: React.SyntheticEvent['target'] }) {
  return (event.currentTarget as HTMLInputElement | HTMLSelectElement).value
}

export function moveSegment(target: Target) {
  const label = target.parentElement
  const previous = label?.parentElement?.querySelector<HTMLInputElement>(
    'input[aria-checked="true"]'
  )?.parentElement
  if (label && previous && previous !== label) {
    const start = previous.getBoundingClientRect()
    const end = label.getBoundingClientRect()
    if (end.width && end.height) {
      label.style.setProperty('--segment-x', start.left - end.left + 'px')
      label.style.setProperty('--segment-y', start.top - end.top + 'px')
      label.style.setProperty('--segment-width', String(start.width / end.width))
      label.style.setProperty('--segment-height', String(start.height / end.height))
      label.dataset.fromSegment = ''
    }
  }
}

export function pageLanguage() {
  return getDocumentWindow()?.document.documentElement.lang || undefined
}

export function calendarFocus(target: Target) {
  const days = target.closest('.days')
  return (key: string) =>
    days?.querySelector<HTMLButtonElement>('[data-day="' + key + '"]')?.focus()
}
