// Drawn controls use these platform colors when a custom theme omits its
// matching semantic token. Keep destructive ink legible in each scheme.
export const presentationPalette = {
  destructive: { dark: '#ffaaa4', light: '#a32d25' },
  disabledDestructive: { dark: '#d48d88', light: '#96544e' },
  scrim: 'rgba(0,0,0,0.32)',
} as const

/** Fallback colours follow the requested theme even on a platform without semantic colours. */
export const systemColorPalettes = {
  light: {
    systemLabel: '#000000',
    systemSecondaryLabel: '#55555c',
    systemSurface: '#ffffff',
    systemSecondarySurface: '#f2f2f7',
    systemSeparator: '#c6c6c8',
    systemLink: '#0059cd',
  },
  dark: {
    systemLabel: '#ffffff',
    systemSecondaryLabel: '#b9b9c0',
    systemSurface: '#000000',
    systemSecondarySurface: '#1c1c1e',
    systemSeparator: '#38383a',
    systemLink: '#65aaff',
  },
}
