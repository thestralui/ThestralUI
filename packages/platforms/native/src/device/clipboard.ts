type ClipboardHost = { copy?(text: string): Promise<void> }

export async function copySelection(
  text: string,
  host: ClipboardHost | undefined,
  nativeControlFailure: (control: string, reason: string) => void
) {
  if (!host?.copy)
    return nativeControlFailure('EditMenu', 'Missing platform clipboard support.')
  await host.copy(text)
}
