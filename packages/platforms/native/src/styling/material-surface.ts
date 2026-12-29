export function surfaceFills(controls?: {
  systemColors?(dark: boolean): { systemSurface?: string }
}): `${string} dark:${string}` | undefined {
  const light = controls?.systemColors?.(false)?.systemSurface
  const dark = controls?.systemColors?.(true)?.systemSurface
  return light && dark ? `${light} dark:${dark}` : undefined
}
