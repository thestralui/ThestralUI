import {
  modulePath as thestraluiPackagePath,
  resolution as thestraluiPackageResolution,
} from '@thestralui/evaluation-fixture/value'
import { resolution as userAliasResolution } from '~/user-alias'
import config from './thestralui.config'
import { oneTsconfigPathsOrder } from '#evaluation-pipeline'

globalThis.__thestraluiFixtureOneTsconfigPathsOrder = oneTsconfigPathsOrder
globalThis.__thestraluiFixturePackageExportPath = thestraluiPackagePath
globalThis.__thestraluiFixturePackageExportResolution = thestraluiPackageResolution

export * from './thestralui.config'
export const thestraluiPackageExportLoaded =
  thestraluiPackageResolution === 'package-export-esm'
export { userAliasResolution }
export default config
