export function systemColors<Color>(
  scheme: 'light' | 'dark',
  PlatformColor: (name: string) => Color,
  {
    platform,
    modules,
  }: {
    platform: string
    modules: {
      ThestralMaterialControls?: { systemColors?(dark: boolean): Record<string, string> }
    }
  },
  nativeControlFailure: (control: string, reason: string) => void
) {
  const iosColors = () => ({
    systemLabel: PlatformColor('labelColor'),
    systemSecondaryLabel: PlatformColor('secondaryLabelColor'),
    systemSurface: PlatformColor('systemBackgroundColor'),
    systemSecondarySurface: PlatformColor('secondarySystemBackgroundColor'),
    systemSeparator: PlatformColor('separatorColor'),
    systemLink: PlatformColor('linkColor'),
  })

  if (platform === 'ios') return iosColors()
  const colors = modules.ThestralMaterialControls?.systemColors?.(scheme === 'dark')
  if (colors) return colors as Record<keyof ReturnType<typeof iosColors>, string>
  nativeControlFailure(
    'SystemColors',
    'Missing native module ThestralMaterialControls.systemColors. Link it and rebuild the app.'
  )
  return {} as Partial<ReturnType<typeof iosColors>>
}
