// The analyzer harness supplies these host-resolved edges in src/fixture.ts.
// Keep declarations outside project/ so they are not analyzer input modules.
declare module '@fixture/ui' {
  export const View: import('react').ComponentType<{
    padding?: number
    gap?: number
    children?: import('react').ReactNode
  }>
}
declare module '@external/ui' {
  export { View } from '@fixture/ui'
}
declare module '@fixture/theme' {
  export const workspaceScale: typeof import('./project/packages/theme/src').workspaceScale
}
declare module '#tokens' {
  export const aliasedToken: typeof import('./project/src/token-barrel').aliasedToken
}
declare module '#missing' {
  export const missingToken: unknown
}
// The host maps the styled factory to the local UI stub. This input exercises
// object-valued variant extraction, independent of the installed frontend.
declare module '@thestralui/tailwind' {
  export { View } from '@fixture/ui'
  export function styled(
    view: typeof import('@fixture/ui').View,
    classes: string,
    options: {
      padding: number
      variants: { size: Record<string, { padding: number }> }
      defaultVariants: { size: string }
    }
  ): import('react').ComponentType<{ id: string }>
}
