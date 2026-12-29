import { runtimeState } from '../runtime/runtime'
import React from 'react'

import type { StaticShapeStyle, StylePiece } from './types/types'
import { stylePieceSymbol } from './types/types'
import { warnOnce } from '../runtime/warnOnce'

const isProd = process.env.NODE_ENV === 'production'

const cacheability = new WeakMap<StylePiece, boolean>()
const flatClausePattern = /(?:^|\s)@?[A-Za-z][A-Za-z0-9-]*(?:\/[A-Za-z0-9_-]+)?:/

export function commitStyleClasses(piece: StylePiece, classes: Record<string, string>) {
  const classesByPiece = (runtimeState().classes ??= new WeakMap())
  classesByPiece.set(piece, classes)
}

const emptyClasses = Object.freeze({})

export function isStylePiece(value: unknown): value is StylePiece {
  return (
    !!value &&
    typeof value === 'object' &&
    stylePieceSymbol in (value as Record<PropertyKey, unknown>)
  )
}

export function isStylePieceCacheable(piece: StylePiece) {
  let cacheable = cacheability.get(piece)
  if (cacheable == null) {
    cacheable = canCacheByTheme(piece[stylePieceSymbol].styleObject)
    cacheability.set(piece, cacheable)
  }
  return cacheable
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

export type MakeStylePiece = (
  definition: StaticShapeStyle,
  layer?: 'base' | 'style'
) => StylePiece

export function createStylePiece(definition: StaticShapeStyle): StylePiece {
  const piece: StylePiece = {
    get className() {
      return Object.values(piece[stylePieceSymbol].byKey).join(' ')
    },
    [stylePieceSymbol]: Object.freeze({
      get byKey(): Record<string, string> {
        return runtimeState().classes?.get(piece) ?? emptyClasses
      },
      styleObject: definition,
    }),
  }
  return Object.freeze(piece)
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
