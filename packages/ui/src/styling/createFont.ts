import { createFont as fillFont } from '@thestralui/core/typography/create-family'
import type { GenericFont } from './types/types'

export const createFont: <A extends GenericFont>(font: A) => A = fillFont
