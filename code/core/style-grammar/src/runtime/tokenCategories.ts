import { createTokenCategoryTable } from './tokenTable'
export * from './tokenTable'
export const propToTokenCategoryCode: Readonly<Record<string, number>> =
  createTokenCategoryTable(process.env.THESTRALUI_TARGET === 'web' ? 'web' : 'native')
