// The analyzer harness supplies these host-resolved edges in src/fixture.ts.
// Keep declarations outside project/ so they are not analyzer input modules.
declare module '@fixture/ui' {
  export const View: typeof import('./project/packages/ui/src').View
}
// External.tsx has a host-supplied component with no local implementation.
declare module '@external/ui' {
  export const View: import('react').ComponentType<{ padding: number }>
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
// Styled.tsx is analyzed as source and never executed. Its synthetic host
// accepts class strings and object variants and returns a JSX component.
// The resolution stub returns null and only supplies the factory's identity.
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
