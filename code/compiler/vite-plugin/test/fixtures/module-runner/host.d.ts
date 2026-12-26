/// <reference path="./packages/components/src/host.d.ts" />

// Vite resolves these fixture imports through the command and evaluation
// plugins in loadThestralUI.test.ts. They do not exist on the filesystem.
declare module '#evaluation-pipeline' {
  const pluginNames: string[]
  export default pluginNames
  export const oneTsconfigPathsOrder: 'pre' | 'post' | null | undefined
  export const sliderResolution: { id?: string; external: boolean }
  export const thestraluiResolution: { id?: string; external: boolean }
}
declare module '@thestralui/evaluation-fixture/value' {
  export const resolution: string
  export const modulePath: string
}
declare module '~/user-alias' {
  export const resolution: typeof import('./packages/workspace/src/user-alias').resolution
}
declare module '#config-space' {
  export const space: number
}
declare var __thestraluiFixtureOwnedEvaluation: string[] | undefined
declare var __thestraluiFixtureOwnedPluginNames: string[]
declare var __thestraluiFixturePackageExportPath: string
declare var __thestraluiFixturePackageExportResolution: string
declare var __thestraluiFixtureOneTsconfigPathsOrder: typeof import('#evaluation-pipeline').oneTsconfigPathsOrder
declare var __thestraluiFixtureSliderIntervalDisabled: string | undefined
declare var __thestraluiFixtureSliderModuleLoaded: boolean
declare var __thestraluiFixtureSliderResolution: typeof import('#evaluation-pipeline').sliderResolution
declare var __thestraluiFixtureThestralUIBarrelLoaded: boolean
declare var __thestraluiFixtureThestralUIResolution: typeof import('#evaluation-pipeline').thestraluiResolution
