import { createFont as fillFont } from '@thestralui/helpers'
import type { GenericFont } from './types'

export const createFont: <A extends GenericFont>(font: A) => A = fillFont
