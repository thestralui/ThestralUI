'use client'

import { dimensions } from './dimensions-api'
export type { WindowSize as DisplayMetrics } from '../../../../contracts/src/environment/viewport'

export const Dimensions = dimensions(true)
