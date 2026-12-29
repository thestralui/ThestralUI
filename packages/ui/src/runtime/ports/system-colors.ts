type SystemName =
  | 'systemLabel'
  | 'systemSecondaryLabel'
  | 'systemSurface'
  | 'systemSecondarySurface'
  | 'systemSeparator'
  | 'systemLink'

export let systemColors: <Color>(
  scheme: 'light' | 'dark',
  PlatformColor: (name: string) => Color,
  environment: {
    platform: string
    modules: {
      ThestralMaterialControls?: {
        systemColors?(dark: boolean): Record<string, string>
      }
    }
  },
  nativeControlFailure: (control: string, reason: string) => void
) => Record<SystemName, string> | Partial<Record<SystemName, Color>>

export function bindSystemColors(host: { systemColors: typeof systemColors }) {
  ;({ systemColors } = host)
}
