'use client'

import React, { use, useContext } from 'react'
import { getConfigMaybe } from '../config'
import { ComponentContext } from '../ComponentContext'
import { hooks } from '../hosts'
import { useNativeTextStyle } from '../NativeTextStyle'
import { getVariable } from '../createVariable'
import { firstEnumerableKey } from '@thestralui/core/style/expand/firstEnumerableKey'
import type { NativeTextMetrics } from '../typography/nativeTextMetrics'
import { useMedia } from '../media/useMediaSubscription'
import { useThemeWithState } from '../theme/useTheme'
import { getThemeStateContext } from '../theme/useThemeState'

const isProd = process.env.NODE_ENV === 'production'

/** internal: this is for thestralui babel plugin usage only */

const EMPTY_EXPRESSIONS: any[] = []
const EMPTY_THEME = {}
const FALLBACK_THEME_CACHE = new WeakMap<object, Record<string, any>>()

const DISABLED_THEME = { disable: true, passThrough: true }
function useStyleTheme(hasParent: boolean) {
  // A duplicate runtime may have a config but no provider in this context.
  // In that case skip subscriptions and let the wrapper use the config below.
  const [theme] = useThemeWithState(hasParent ? EMPTY_THEME : DISABLED_THEME, !hasParent)
  return hasParent ? theme : null
}

export const _withStableStyle = (
  Component: any,
  createStyle: (theme: any, expressions: any[]) => object,
  hasThemeKeys?: boolean,
  hasMediaKeys?: boolean,
  // a flattened native text with its own font size and line height: element
  // children read them from the text context, as under the runtime Text
  textMetrics?: Required<Pick<NativeTextMetrics, 'fontSize' | 'lineHeight'>>
) => {
  const views = hasThemeKeys && hooks.textStyle ? hooks.getBaseViews?.() : undefined
  const text = !!views && Component === views.Text
  // These choices belong to the compiled wrapper and never vary per render.
  const useCompiledTheme = hasThemeKeys ? useStyleTheme : () => null
  const useCompiledMedia = hasMediaKeys ? useMedia : () => null
  const Stable = React.memo(function WithStableStyle(props: any) {
    const { ref, _expressions = EMPTY_EXPRESSIONS, style, ...rest } = props

    const parentId = useContext(getThemeStateContext())

    const theme = useCompiledTheme(!!parentId)
    const media = useCompiledMedia()
    const componentContext = textMetrics ? use(ComponentContext) : null

    const resolvedExpressions = media
      ? _expressions.map((expr: any) =>
          // ['gtLg', cond] needs the media query and the runtime condition
          Array.isArray(expr)
            ? !!(media[expr[0]] && expr[1])
            : typeof expr === 'string'
              ? media[expr]
              : expr
        )
      : _expressions

    let resolvedTheme: any = theme || EMPTY_THEME
    if (hasThemeKeys && !parentId) {
      // monorepo edge case: ThemeStateContext is from a different instance
      const config = getConfigMaybe()
      const themes = config?.themes
      if (themes) {
        const first = firstEnumerableKey(themes)
        if (first !== undefined) {
          const fallbackTheme = themes.light || themes.dark || themes[first]
          let gettableTheme = FALLBACK_THEME_CACHE.get(fallbackTheme)
          if (!gettableTheme) {
            gettableTheme = {}
            for (const key in fallbackTheme) {
              const value = fallbackTheme[key]
              gettableTheme[key] =
                typeof (value as any)?.get === 'function'
                  ? value
                  : {
                      ...(value && typeof value === 'object' ? value : { val: value }),
                      get: () => getVariable(value),
                    }
            }
            FALLBACK_THEME_CACHE.set(fallbackTheme, gettableTheme)
          }
          resolvedTheme = gettableTheme
        }
      }
      if (!isProd && process.env.NODE_ENV === 'development') {
        console.warn(
          '[@thestralui] _withStableStyle: no ThemeStateContext found. ' +
            'This usually means duplicate thestralui instances in a monorepo. ' +
            'Falling back to default theme from config.'
        )
      }
    }

    // The compiler emits a static declaration and a theme binding for a
    // bare Text. Track that binding without replacing the theme's ink in
    // backgrounds, decorations, named tokens or authored styles.
    const defaults = useNativeTextStyle(views?.TextAncestor, text)
    let bodyColor: unknown
    if (defaults && resolvedTheme.color) {
      const foreground = resolvedTheme.color
      resolvedTheme = Object.create(resolvedTheme)
      resolvedTheme.color = { get: () => (bodyColor = foreground.get()) }
    }
    const declarations = createStyle(resolvedTheme, resolvedExpressions)
    const body =
      defaults &&
      !textMetrics &&
      bodyColor != null &&
      Array.isArray(declarations) &&
      declarations.length === 2 &&
      declarations[0] &&
      Object.keys(declarations[0]).length === 0 &&
      declarations[1]?.color === bodyColor &&
      Object.keys(declarations[1]).length === 1
    if (body && !ref && !style) {
      const label = defaults.render(rest)
      if (label) return label
    }
    // VirtualizedList clones its empty element with a possibly undefined style.
    // Keep the compiled style underneath any overrides supplied by the parent.
    const compiled = body ? defaults.style : declarations
    const content = (
      <Component
        ref={ref}
        {...rest}
        style={style == null ? compiled : [compiled, style]}
      />
    )
    const children = rest.children
    if (
      !componentContext ||
      children === null ||
      typeof children !== 'object' ||
      (componentContext.inText &&
        componentContext.parentFontSize === textMetrics!.fontSize &&
        componentContext.parentLineHeight === textMetrics!.lineHeight &&
        componentContext.animatedText === null)
    ) {
      return content
    }
    return (
      <ComponentContext.Provider
        {...componentContext}
        inText
        parentFontSize={textMetrics!.fontSize}
        parentLineHeight={textMetrics!.lineHeight}
        animatedText={null}
      >
        {content}
      </ComponentContext.Provider>
    )
  })
  // Preserve the native host kind for parents that need the pre-flattening
  // layout bounds of a text row.
  if (text) hooks.textStyle?.compiled.add(Stable)
  return Stable
}
