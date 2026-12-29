import { getNativeCapabilities } from '@thestralui/constants'
import { createMaterialTextMetrics } from './textMetrics'

export const { getMaterialTextPreview, getMaterialChoiceInsets } =
  createMaterialTextMetrics(() => getNativeCapabilities().modules.ThestralMaterial)
