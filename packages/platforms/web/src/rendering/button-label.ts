export function hasButtonLabel(id: string | undefined) {
 const button = typeof document !== 'undefined' && id ? document.getElementById(id) : null
 return button?.tagName === 'BUTTON' && Array.from((button as HTMLButtonElement).labels).some(
   (label) => label.textContent?.trim() || label.getAttribute('aria-label')?.trim())
}
