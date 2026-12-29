import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI } from 'thestralui/styling'
import {
  modulePath as packageExportPath,
  resolution as packageExportResolution,
} from '@thestralui/evaluation-fixture/value'
import { Slider } from 'thestralui/slider'
import { resolution as conditionalResolution } from '@fixture/conditional'
import { Slider as ThestralUIBarrelSlider } from 'thestralui'
import evaluationPluginNames, {
  oneTsconfigPathsOrder,
  sliderResolution,
  thestraluiResolution,
} from '#evaluation-pipeline'
import {
  resolution as commandResolution,
  space as commandSpace,
} from '#command-resolution'
import { space as configSpace } from '#config-space'
import { fixtureSpace, resolution as workspaceResolution } from '#workspace-resolution'
import { resolution as pluginResolution } from '#plugin-resolution'

globalThis.__thestraluiFixtureEvaluationOrder ??= []
globalThis.__thestraluiFixtureEvaluationOrder.push('config')
globalThis.__thestraluiFixtureOwnedEvaluation?.push('import:config')
globalThis.__thestraluiFixtureOwnedPluginNames = evaluationPluginNames
globalThis.__thestraluiFixtureSliderIntervalDisabled =
  process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
globalThis.__thestraluiFixtureSliderModuleLoaded = Boolean(Slider)
globalThis.__thestraluiFixtureSliderResolution = sliderResolution
globalThis.__thestraluiFixtureThestralUIBarrelLoaded = Boolean(ThestralUIBarrelSlider)
globalThis.__thestraluiFixtureThestralUIResolution = thestraluiResolution

export const compilerResolution = `${conditionalResolution}:${workspaceResolution}:${pluginResolution}:${commandResolution}`
export const sliderIntervalDisabled = process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
export const sliderModuleLoaded = Boolean(Slider)
export const thestraluiBarrelLoaded = Boolean(ThestralUIBarrelSlider)
export const viteEnvironment = process.env.VITE_ENVIRONMENT
export {
  evaluationPluginNames,
  oneTsconfigPathsOrder,
  packageExportPath,
  packageExportResolution,
  sliderResolution,
  thestraluiResolution,
}

export default createThestralUI({
  ...defaultConfig,
  media: {
    ...defaultConfig.media,
    sm: {
      ...defaultConfig.media.sm,
      minWidth: fixtureSpace + commandSpace + configSpace,
    },
  },
  tokens: {
    ...defaultConfig.tokens,
    space: {
      ...defaultConfig.tokens.space,
      fixture: fixtureSpace + commandSpace + configSpace,
    },
  },
})
