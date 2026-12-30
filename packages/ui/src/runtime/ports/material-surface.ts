export let surfaceFills: (controls?: {
  systemColors?(dark: boolean): {
    systemSurface?: string
  }
}) => `${string} dark:${string}` | undefined

export function bindMaterialSurface(host: { surfaceFills: typeof surfaceFills }) {
  ;({ surfaceFills } = host)
}
