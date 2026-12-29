import type { CopySelection } from '@thestralui/contracts/device/clipboard'

export let copySelection: CopySelection

export function bindClipboard(host: { copySelection: typeof copySelection }) {
  ;({ copySelection } = host)
}
