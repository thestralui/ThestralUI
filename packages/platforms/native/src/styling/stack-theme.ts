// Native Stack supplies the theme's primary and text colors when the route
// omits them. Use dynamic system ink only when UIKit shares the app scheme.
export function stackTheme<
  Theme extends { dark: boolean; fonts: object; colors: object },
>(
  theme: Theme,
  ReactNative: {
    Appearance?: { getColorScheme?(): string | null | undefined }
    PlatformColor: (name: string) => unknown
  }
) {
  const device =
    'Appearance' in ReactNative ? ReactNative.Appearance?.getColorScheme?.() : undefined
  const mismatch = device != null && theme.dark !== (device === 'dark')
  // An explicit theme font would also override the title and back label in
  // the classic navigation bar. Empty styles preserve UIKit's standard fonts.
  const fonts = { regular: {}, medium: {}, bold: {}, heavy: {} } as typeof theme.fonts
  return {
    ...theme,
    fonts,
    colors: mismatch
      ? theme.colors
      : {
          ...theme.colors,
          primary: ReactNative.PlatformColor('systemBlueColor') as unknown as string,
          text: ReactNative.PlatformColor('labelColor') as unknown as string,
        },
  }
}
