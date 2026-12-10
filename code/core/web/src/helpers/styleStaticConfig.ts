import {
  stylePropsInput,
  stylePropsText,
  validStyles as viewStyles,
} from '@thestralui/helpers'
import type { StaticConfig, StylePiece, ThestralUIInternalConfig } from '../types'
import { createStylePiece } from '../style'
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
    createStylePiece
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
