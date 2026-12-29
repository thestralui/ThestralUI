import { stylePropsInput, stylePropsText, validStyles as viewStyles } from './helpers'
import type { StaticConfig, StylePiece, ThestralUIInternalConfig } from './types/types'
import { createStylePiece } from './style'
import { compileStylePieceRuntime } from './getSplitStyles'
import { getConfigRevisionState } from './grammarConfig'

export type StyleStaticConfig = {
  baseStyle: Record<string, any> | undefined
  baseVariantProps: Record<string, any> | undefined
  baseStylePiece: StylePiece | undefined
  baseStylePieces: Record<string, StylePiece> | undefined
  defaultProps: Record<string, any> | undefined
  styledContextKeys: Set<string> | null
  variants: StaticConfig['variants']
  variantStyleResolver: any
  passthroughClassName: string | undefined
}

export function getStyleStaticConfig(
  staticConfig: StaticConfig,
  conf: ThestralUIInternalConfig
): StyleStaticConfig {
  return getConfigRevisionState(conf).styleStaticConfig(
    staticConfig,
    conf,
    getComponentStyleProps(staticConfig),
    (definition, layer) => {
      const piece = createStylePiece(definition, layer)
      if (process.env.THESTRALUI_TARGET === 'web')
        compileStylePieceRuntime(piece, layer ?? 'style')
      return piece
    }
  )
}

export function getComponentStyleProps(staticConfig: StaticConfig) {
  return (
    staticConfig.validStyles ||
    (staticConfig.isInput
      ? stylePropsInput
      : staticConfig.isText
        ? stylePropsText
        : viewStyles)
  )
}
