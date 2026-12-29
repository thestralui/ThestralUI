export * from '@thestralui/core/theme/theme-builder/ThemeBuilder'
export * from '@thestralui/core/theme/create-theme/index'

export { createStudioThemes } from './createStudioThemes'
export {
  createThemes,
  createV4Themes,
  createPalettes,
  createV4ThemeBuilder,
  type CreateThemesProps,
} from './createThemes'

export { defaultTemplates } from './defaultTemplates'
/** @deprecated component themes are no longer recommended */
export { defaultComponentThemes } from './defaultComponentThemes'

export {
  PALETTE_BACKGROUND_OFFSET,
  getThemeSuitePalettes,
} from '@thestralui/core/theme/theme-builder/getThemeSuitePalettes'

// copied from themes to avoid cyclic dep
export { masks } from '@thestralui/core/theme/theme-builder/masks'

export type * from '@thestralui/core/theme/theme-builder/types'
