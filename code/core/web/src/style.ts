import React from 'react'

import type { StaticShapeStyle, StylePiece, ThemeParsed, TextStyle } from './types'
import { stylePieceSymbol } from './types'
import { warnOnce } from './helpers/warnOnce'

const isProd = process.env.NODE_ENV === 'production'

type StylePieceLayer = 'base' | 'style'
type StylePieceCompiler = (piece: StylePiece, layer: StylePieceLayer) => void
type StylePieceResolver = (
  piece: StylePiece,
  theme: ThemeParsed,
  themeName: string
) => TextStyle
export let resolveRenderedStylePiece: StylePieceResolver | undefined
let compileStylePiece: StylePieceCompiler | undefined
const uncacheablePieces = new WeakSet<StylePiece>()
const flatClausePattern = /(?:^|\s)@?[A-Za-z][A-Za-z0-9-]*(?:\/[A-Za-z0-9_-]+)?:/

export function setStylePieceCompiler(
  compiler: StylePieceCompiler,
  resolver: StylePieceResolver
) {
  compileStylePiece = compiler
  if (process.env.THESTRALUI_TARGET === 'web') resolveRenderedStylePiece = resolver
}

export function setStandaloneStyleCompiler(compiler: StylePieceCompiler) {
  compileStylePiece ??= compiler
}

export function isStylePiece(value: unknown): value is StylePiece {
  return (
    !!value &&
    typeof value === 'object' &&
    stylePieceSymbol in (value as Record<PropertyKey, unknown>)
  )
}

export function isStylePieceCacheable(piece: StylePiece) {
  return !uncacheablePieces.has(piece)
}

function canCacheByTheme(definition: StaticShapeStyle) {
  for (const key in definition) {
    const value = definition[key as keyof StaticShapeStyle]
    if (
      (typeof value === 'string' &&
        (flatClausePattern.test(value) ||
          (process.env.THESTRALUI_TARGET === 'native' &&
            (key === 'fontSize' ||
              key === 'fontWeight' ||
              key === 'lineHeight' ||
              key === 'letterSpacing')))) ||
      (value && typeof value === 'object')
    ) {
      return false
    }
  }
  return true
}

export function createStylePiece(
  definition: StaticShapeStyle,
  layer: StylePieceLayer = 'style'
): StylePiece {
  const piece: StylePiece = {
    className: '',
    [stylePieceSymbol]: {
      byKey: {},
      styleObject: definition,
    },
  }
  if (!canCacheByTheme(definition)) {
    uncacheablePieces.add(piece)
  }
  compileStylePiece?.(piece, layer)
  return piece
}

/**
 * Creates a statically-shaped style fragment. The fragment is accepted only by
 * ThestralUI's `style` prop; array order uses the style prop's normal last-wins
 * precedence.
 */
export function style(definition: StaticShapeStyle): StylePiece {
  if (!isProd && process.env.NODE_ENV === 'development') {
    // the owner is the component rendering right now. the hooks dispatcher
    // (`H`) stays set between renders, so it flags module-scope pieces in any
    // module loaded after the first render
    const internals = (React as any)
      .__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE
    if (internals?.A?.getOwner?.()) {
      warnOnce(
        '[thestralui] style() was called during render. Define style pieces at module scope so their rules compile once.'
      )
    }
  }
  return createStylePiece(definition)
}
