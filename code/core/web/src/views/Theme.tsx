'use client'

import { RenderTheme } from './RenderTheme'
import { createRefComponent, useComposedRefs } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import { getThemeClassNames, reservedThemeProps } from '@thestralui/helpers'
import React, { Children, Fragment, cloneElement, isValidElement } from 'react'
import { variableToString } from '../createVariable'
import {
  removeNativeStyleScope,
  updateNativeStyleScope,
} from '../helpers/nativeStyleEngine'
import { warnOnce } from '../helpers/warnOnce'
import { useThemeWithState } from '../hooks/useTheme'
import {
  getThemeProviderScope,
  getThemeDebugProps,
  ThemeStateContext,
} from '../hooks/useThemeState'
import type { ThemeState, UseThemeWithStateProps } from '../types'
import { ThemeDebug } from './ThemeDebug'

const isProd = process.env.NODE_ENV === 'production'

type ThemeComponentPropsOnly = UseThemeWithStateProps & { contain?: boolean }

export const Theme = createRefComponent(function Theme(
  props: ThemeComponentPropsOnly,
  ref
) {
  // Keep the provider and its descendants mounted while bypassing the override.
  return (
    <ActiveTheme
      {...(props.disable
        ? { disable: true, passThrough: true, children: props.children }
        : props)}
      ref={ref}
    />
  )
})

const useNativeThemeScope =
  process.env.THESTRALUI_TARGET === 'native'
    ? function useNativeThemeScope({ id, name, theme }: ThemeState, disabled?: boolean) {
        useIsomorphicLayoutEffect(() => {
          if (disabled) return
          updateNativeStyleScope(id, name, theme)
          return () => removeNativeStyleScope(id)
        }, [id, name, theme, disabled])
      }
    : () => {}

const ActiveTheme = createRefComponent(function ActiveTheme(
  props: ThemeComponentPropsOnly & {
    _isRoot?: typeof React.useId
    'disable-child-theme'?: boolean
  },
  ref
) {
  'use no memo'

  if (!isProd && process.env.NODE_ENV === 'development') {
    for (const key in props) {
      // bundler dev tooling stamps source locations onto every element
      // (`data-one-source` on web, `srcloc` on native); those are not values
      if (!reservedThemeProps[key] && key !== 'srcloc' && !key.startsWith('data-')) {
        warnOnce(
          `theme-update:${key}`,
          `<Theme ${key}=...> no longer accepts inline values. Wrap the subtree in <ThemeUpdate ${key}=...> instead.`
        )
      }
    }
  }

  const { passThrough } = props

  const isRoot = !!props._isRoot

  // pass forThemeView=true so the descendant-cascade effect is installed —
  // <Theme> pushes themeState.id into ThemeStateContext, so children subscribe
  // under this id and need to be notified when our propsKey changes.
  const [, themeState] = useThemeWithState(props, isRoot, true)

  useNativeThemeScope(themeState, props.disable)

  const disableDirectChildTheme = props['disable-child-theme']

  const { shallow, forceClassName } = props
  const directChild = isValidElement<{
    ref?: React.Ref<unknown>
    children?: React.ReactNode
  }>(props.children)
    ? props.children
    : null
  const mergedRef = useComposedRefs(ref, directChild?.props.ref)
  const outer = React.useContext(ThemeStateContext)
  const scope = getThemeProviderScope(themeState)!
  function prepareChild(child: React.ReactNode) {
    let next = disableDirectChildTheme && !passThrough ? disableChildTheme(child) : child
    if (
      isValidElement<{ ref?: React.Ref<unknown>; children?: React.ReactNode }>(next) &&
      next.type !== Fragment
    ) {
      if (ref && directChild) next = cloneElement(next, { ref: mergedRef })
      if (
        shallow !== undefined &&
        isValidElement<{ children?: React.ReactNode }>(next) &&
        (React.isValidElement(next.props.children) || Array.isArray(next.props.children))
      ) {
        next = cloneElement(
          next,
          undefined,
          <ThemeStateContext.Provider value={shallow && !passThrough ? outer : scope}>
            {isWeb && shallow && !passThrough && getThemeProviderScope(outer)
              ? getThemedChildren(
                  next.props.children,
                  getThemeProviderScope(outer)!.current,
                  { forceClassName: true }
                )
              : next.props.children}
          </ThemeStateContext.Provider>
        )
      }
    }
    return next
  }
  let children = directChild
    ? prepareChild(directChild)
    : disableDirectChildTheme || shallow !== undefined
      ? Children.map(props.children, prepareChild)
      : props.children

  if (!isProd && process.env.NODE_ENV === 'development' && props.debug === 'visualize') {
    children = (
      <ThemeDebug {...getThemeDebugProps(themeState, props)}>{children}</ThemeDebug>
    )
  }

  if (process.env.THESTRALUI_TARGET === 'native') {
    children = <RenderTheme state={themeState}>{children}</RenderTheme>
  }

  // A span changes parsing in SVG, table and select contexts. Put the
  // theme on the legal host itself, including hosts inside fragments.
  const direct =
    isWeb &&
    forceClassName !== false &&
    (hasRestrictedHost(children) ||
      (props.contain && typeof directChild?.type === 'string'))
  if (direct) children = scopeHosts(children, themeState, props, isRoot)
  children = (
    <ThemeStateContext.Provider value={getThemeProviderScope(themeState)!}>
      {children}
    </ThemeStateContext.Provider>
  )

  if (!isProd && process.env.NODE_ENV === 'development' && props.debug && !passThrough) {
    console.warn('getThemedChildren', { forceClassName, themeState })
  }

  // Keep the same root host when scheme ownership moves to the document.
  return isWeb && !direct && (isRoot || forceClassName !== false)
    ? getThemedChildren(children, themeState, props, isRoot)
    : children
})

;(Theme as typeof Theme & { avoidForwardRef?: boolean })['avoidForwardRef'] = true

export function themeClassName(state: ThemeState, isRoot = false, forceScheme = false) {
  const { name, scheme, schemeAuthored } = state
  const classes = getThemeClassNames(name, isRoot, schemeAuthored)
  return (state.isInverse || forceScheme) && schemeAuthored && scheme && scheme !== name
    ? `${classes} t_${scheme}`
    : classes
}

const restricted = new Set(
  'summary legend caption col colgroup thead tbody tfoot tr td th option optgroup g path text tspan rect circle ellipse defs use line polygon polyline mask clipPath symbol image stop linearGradient radialGradient pattern foreignObject filter title desc marker textPath animate animateMotion animateTransform set switch view metadata mpath feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence'.split(
    ' '
  )
)

function hasRestrictedHost(children: React.ReactNode): boolean {
  return Children.toArray(children).some(
    (child) =>
      isValidElement<{ children?: React.ReactNode }>(child) &&
      (child.type === Fragment
        ? hasRestrictedHost(child.props.children)
        : typeof child.type === 'string' && restricted.has(child.type))
  )
}

function scopeHosts(
  children: React.ReactNode,
  state: ThemeState,
  props: ThemeComponentPropsOnly,
  isRoot: boolean
): React.ReactNode {
  return Children.map(children, (child) => {
    if (
      !isValidElement<{
        children?: React.ReactNode
        className?: string
        style?: React.CSSProperties
      }>(child)
    )
      return child
    if (child.type === Fragment)
      return cloneElement(
        child,
        {},
        scopeHosts(child.props.children, state, props, isRoot)
      )
    if (typeof child.type !== 'string' || props.passThrough) return child
    const classes =
      state.isNew || props.forceClassName
        ? themeClassName(state, isRoot, props.forceClassName)
        : ''
    return cloneElement(child, {
      className: [
        child.props.className,
        props.className,
        classes,
        props._themeUpdate?.className,
        'is_Theme',
      ]
        .filter(Boolean)
        .join(' '),
      style: {
        color: state.isNew ? variableToString(state.theme?.color) : undefined,
        ...(props.contain && { contain: 'strict' }),
        ...child.props.style,
      },
    })
  })
}

// Opaque hosts and explicit Theme boundaries need a CSS scope of their own.
export function getThemedChildren(
  children: React.ReactNode,
  state: ThemeState | { languageClassName: string },
  props: ThemeComponentPropsOnly = {},
  isRoot = false
) {
  // A language boundary only scopes CSS. Establishing a Text component here
  // would make descendants inherit a text ancestor and require a provider.
  if ('languageClassName' in state) {
    return (
      <span className={state.languageClassName} style={{ display: 'contents' }}>
        {children}
      </span>
    )
  }
  const active = !props.passThrough && !props.disable && props.forceClassName !== false
  const classes =
    active && (state.isNew || props.forceClassName)
      ? themeClassName(state, isRoot, props.forceClassName)
      : ''
  const inline = active && props._themeUpdate?.className
  const color = active && state.isNew ? variableToString(state.theme?.color) : undefined
  return (
    <span
      className={`${classes} is_Theme${inline ? ` ${inline}` : ''}${props.className ? ` ${props.className}` : ''}`}
      style={{
        display: props.contain ? 'block' : 'contents',
        contain: props.contain ? 'strict' : undefined,
        color,
      }}
    >
      {children}
    </span>
  )
}

// A Fragment accepts only key, ref and children, so the marker goes to its children;
// host elements would only render it as a DOM attribute.
function disableChildTheme(child: React.ReactNode): React.ReactNode {
  if (!isValidElement(child) || typeof child.type === 'string') return child
  if (child.type === Fragment) {
    const { children } = child.props as { children?: React.ReactNode }
    return cloneElement(child, undefined, Children.map(children, disableChildTheme))
  }
  return cloneElement(child, { ['data-disable-theme']: true } as any)
}
