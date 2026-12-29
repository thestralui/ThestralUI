type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>

export function hasForm(host: unknown) {
  return !!(host as Target | null)?.closest?.('form')
}

export function restoreChecked(input: HTMLInputElement, checked: boolean) {
  input.checked = checked
}
