type ClipboardHost = {
  copy?(text: string): Promise<void>
}
export function copySelection(
  text: string,
  host: ClipboardHost | undefined,
  nativeControlFailure: (control: string, reason: string) => void
): Promise<void>
