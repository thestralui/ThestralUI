// These evaluation modules are supplied by the workspace's Vite plugins.
declare module '#command-resolution' {
  export const resolution: 'build-only' | 'serve-only'
  export const space: number
}
declare module '#workspace-resolution' {
  export const resolution: string
  export const fixtureSpace: number
}
declare module '#plugin-resolution' {
  export const resolution: 'user-plugin'
}
declare var __thestraluiFixtureEvaluationOrder: string[] | undefined
