import { getNativeCapabilities, nativeControlFailure } from '@thestralui/constants'

export async function copySelection(text: string) {
  const { modules, platform } = getNativeCapabilities()
  const host = platform === 'ios' ? modules.ThestralAppearance : modules.ThestralMaterial
  if (!host?.copy)
    return nativeControlFailure('EditMenu', 'Missing platform clipboard support.')
  await host.copy(text)
}
