import { createFont as fillFont } from './helpers'
import type { GenericFont } from './types/types'

export const createFont: <A extends GenericFont>(font: A) => A = fillFont
