export let claimThemeClass: (
  name: string,
  marker?: unknown,
  placement?: 'html' | 'body'
) => () => void

export let writeFontStyle: (name: string, declarations: string[]) => void

export function bindBrowserStyles(host: {
  claimThemeClass: typeof claimThemeClass
  writeFontStyle: typeof writeFontStyle
}) {
  ;({ claimThemeClass, writeFontStyle } = host)
}
