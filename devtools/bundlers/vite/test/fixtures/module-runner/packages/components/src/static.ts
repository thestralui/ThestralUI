import { FixtureFrame } from './FixtureFrame'
import { compilerResolution } from './resolution'

globalThis.__thestraluiFixtureEvaluationOrder ??= []
globalThis.__thestraluiFixtureEvaluationOrder.push('component')

export default { FixtureFrame, compilerResolution }
