export let retainOverride: (override: {
  identifier: string
  rules: string[]
}) => (() => void) | undefined

export let initialStyles: (config: { getCSS(): string }, nonce?: string) => string

export function bindThemeStyles(host: {
  retainOverride: typeof retainOverride
  initialStyles: typeof initialStyles
}) {
  ;({ retainOverride, initialStyles } = host)
}
