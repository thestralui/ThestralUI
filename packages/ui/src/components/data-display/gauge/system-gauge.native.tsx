import { isIos } from '../../../runtime/environment'
import { GaugeGroup } from './gauge.parts'

export { Gauge as SystemMeter } from './gauge.parts'

// SwiftUI keeps fractional baselines together in one native stack. Android
// receives an independent accessible range for each reading in the shared row loop.
export const SystemGroup = isIos ? GaugeGroup : undefined
