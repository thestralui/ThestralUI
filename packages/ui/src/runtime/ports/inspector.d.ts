export function inspectStyles(node: unknown): void
export function inspectComponent(
  readHost: () => unknown,
  displayName: string | undefined,
  options: boolean | { key?: string; delay?: number } | undefined,
  caption: () => Promise<object>
): (() => void) | undefined
