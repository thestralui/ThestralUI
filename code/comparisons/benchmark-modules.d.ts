/// <reference types="bun" />

// The v2 control is a separate npm project. Its dist entries are JS-only.
declare module '*v2-control/node_modules/@thestralui/config-default/dist/index.cjs' {
  export function getDefaultThestralUIConfig(platform: 'web' | 'native'): object
}

declare module '*v2-control/node_modules/@thestralui/web/dist/esm/index.mjs' {
  export function getSplitStyles(
    props: Record<string, unknown>,
    staticConfig: object,
    theme: object,
    themeName: string,
    state: { unmounted: boolean },
    options: { isAnimated: boolean; noClass: boolean; resolveValues: 'auto' },
    parent: object,
    context: { animationDriver: object; groups: { state: object } },
    groupContext: undefined,
    element?: string,
    startedUnhydrated?: boolean
  ): object | null
}

declare module '*v2-control/node_modules/thestralui/dist/esm/index.mjs' {
  export function createThestralUI(config: object): object
  export const View: typeof import('../core/web/src').View
  export const Text: typeof import('../core/web/src').Text
  export const styled: typeof import('../core/web/src').styled
}
