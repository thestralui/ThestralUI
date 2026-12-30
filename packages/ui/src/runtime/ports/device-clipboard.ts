type ClipboardHost = {
  copy?(text: string): Promise<void>
}

export let copySelection: (
  text: string,
  host: ClipboardHost | undefined,
  nativeControlFailure: (control: string, reason: string) => void
) => Promise<void>

export function bindDeviceClipboard(host: { copySelection: typeof copySelection }) {
  ;({ copySelection } = host)
}
