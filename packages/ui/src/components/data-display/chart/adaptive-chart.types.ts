import type { Look } from '../../control.types'
import type { ChartProps as Series } from './chart.model'

export type ChartProps = Series &
  Look & {
    loading?: boolean
    error?: string
    emptyText?: string
  }
export type { ChartDatum, ChartMark } from './chart.model'
