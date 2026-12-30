import { createThestralUI } from 'thestralui/styling'
import { Dialog, show as renderDialog } from './DirectComponentRoot'

export function show() {
  renderDialog(createThestralUI)
}

export async function hasSharedIdentity() {
  return Dialog === (await import('thestralui/unstyled')).Dialog
}
