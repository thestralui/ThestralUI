import type { StaticConfig, StylePiece, ThestralUIInternalConfig } from '../types'
import type { createStylePiece } from '../style'
import type { StyleStaticConfig } from './styleStaticConfig'

const styleStaticConfigCache = new WeakMap<
  StaticConfig,
  WeakMap<ThestralUIInternalConfig, { revision: number; value: StyleStaticConfig }>
>()

export function resolveStyleStaticConfig(
  staticConfig: StaticConfig,
  conf: ThestralUIInternalConfig,
  revision: number,
  validStyles: Readonly<Record<string, boolean>>,
  makePiece: typeof createStylePiece
): StyleStaticConfig {
  let configCache = styleStaticConfigCache.get(staticConfig)
  const cached = configCache?.get(conf)
  if (cached?.revision === revision) return cached.value

  const normalized = staticConfig.styleFrontend?.normalizeStaticConfig?.(
    staticConfig,
    conf
  )
  const variants = normalized ? normalized.variants : staticConfig.variants
  const authoredBaseStyle = normalized ? normalized.baseStyle : staticConfig.baseStyle
  const authoredDefaultProps = staticConfig.defaultProps
  const keys = staticConfig.contextProps || staticConfig.context?.propKeys
  const styledContextKeys = keys ? new Set(keys) : null
  let baseStyle: Record<string, any> | undefined
  let baseVariantProps: Record<string, any> | undefined
  let defaultProps: Record<string, any> | undefined
  if (authoredDefaultProps) {
    for (const key in authoredDefaultProps) {
      const isVariant = Boolean(variants?.[key])
      const isStyle =
        key !== 'transition' && (key in validStyles || key in conf.shorthands)
      if ((isStyle && !isVariant) || (isVariant && !authoredBaseStyle)) {
        ;(baseStyle ||= {})[key] = authoredDefaultProps[key]
      }
      if (
        isVariant ||
        !isStyle ||
        staticConfig.inlineProps?.has(key) ||
        styledContextKeys?.has(key)
      ) {
        ;(defaultProps ||= {})[key] = authoredDefaultProps[key]
      }
      if (isVariant) {
        ;(baseVariantProps ||= {})[key] = authoredDefaultProps[key]
      }
    }
    if (authoredBaseStyle) {
      Object.assign((baseStyle ||= {}), authoredBaseStyle)
      if (baseVariantProps) {
        for (const key in baseVariantProps) {
          delete baseStyle[key]
          baseStyle[key] = baseVariantProps[key]
        }
      }
    }
  }
  const resolvedBaseStyle = baseStyle || authoredBaseStyle
  let baseStylePiece
  let baseStylePieces: Record<string, StylePiece> | undefined
  if (resolvedBaseStyle && !(staticConfig as any).disableBaseStylePiece) {
    let directBaseStyle: Record<string, any> | undefined
    const flushDirectBaseStyle = () => {
      if (!directBaseStyle) return
      const piece = makePiece(directBaseStyle, 'base')
      baseStylePiece ||= piece
      baseStylePieces ||= {}
      for (const key in directBaseStyle) {
        baseStylePieces[key] = piece
      }
      directBaseStyle = undefined
    }
    for (const key in resolvedBaseStyle) {
      const expanded = (conf.shorthands as Record<string, string | undefined>)[key] || key
      if (
        key !== 'transition' &&
        !variants?.[key] &&
        !staticConfig.inlineProps?.has(expanded) &&
        expanded in validStyles
      ) {
        ;(directBaseStyle ||= {})[key] = resolvedBaseStyle[key]
      } else {
        // A default variant between direct declarations must run at that exact
        // authored position. Keeping separate contiguous pieces preserves the
        // base layer's ordinary last-write order while still precompiling it.
        flushDirectBaseStyle()
      }
    }
    flushDirectBaseStyle()
  }
  const value: StyleStaticConfig = {
    baseStyle: resolvedBaseStyle,
    baseVariantProps,
    baseStylePiece,
    baseStylePieces,
    defaultProps,
    styledContextKeys,
    variants,
    variantStyleResolver: (staticConfig as any).variantStyleResolver,
    passthroughClassName: normalized
      ? normalized.passthroughClassName
      : staticConfig.passthroughClassName,
  }

  if (!configCache) {
    configCache = new WeakMap()
    styleStaticConfigCache.set(staticConfig, configCache)
  }
  configCache.set(conf, { revision, value })
  return value
}
