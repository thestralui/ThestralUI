export function retainOverride(override: {
  identifier: string
  rules: string[]
}): (() => void) | undefined
export function initialStyles(config: { getCSS(): string }, nonce?: string): string
