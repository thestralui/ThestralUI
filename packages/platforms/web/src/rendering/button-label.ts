import { getBrowserWindow } from '../environment/browserMedia'
export function hasButtonLabel(id: string | undefined) {
  const button = id ? getBrowserWindow()?.document.getElementById(id) : null
  return (
    button?.tagName === 'BUTTON' &&
    Array.from((button as HTMLButtonElement).labels).some(
      (label) => label.textContent?.trim() || label.getAttribute('aria-label')?.trim()
    )
  )
}
