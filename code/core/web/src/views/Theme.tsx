import { createRefComponent } from '@thestralui/compose-refs'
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
import { getThemeProviderScope, ThemeStateContext } from '../hooks/useThemeState'
import type { ThemeState, UseThemeWithStateProps } from '../types'
import { ThemeDebug } from './ThemeDebug'

const isProd = process.env.NODE_ENV === 'production'

type ThemeComponentPropsOnly = UseThemeWithStateProps & { contain?: boolean }

export const Theme = createRefComponent(function Theme(
  props: ThemeComponentPropsOnly,
  ref
) {
  return props.disable ? props.children : <ActiveTheme {...props} ref={ref} />
})

const useNativeThemeScope =
  process.env.THESTRALUI_TARGET === 'native'
    ? function useNativeThemeScope({ id, name, theme }: ThemeState) {
        useIsomorphicLayoutEffect(() => {
          updateNativeStyleScope(id, name, theme)
          return () => removeNativeStyleScope(id)
        }, [id, name, theme])
      }
    : () => {}

const ActiveTheme = createRefComponent(function ActiveTheme(
  props: ThemeComponentPropsOnly,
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

  const isRoot = !!props['_isRoot']

  // pass forThemeView=true so the descendant-cascade effect is installed —
  // <Theme> pushes themeState.id into ThemeStateContext, so children subscribe
  // under this id and need to be notified when our propsKey changes.
  const [, themeState] = useThemeWithState(props, isRoot, true)

  useNativeThemeScope(themeState)

  const disableDirectChildTheme = props['disable-child-theme']

  let finalChildren = disableDirectChildTheme
    ? Children.map(props.children, (child) =>
        passThrough ? child : disableChildTheme(child)
      )
    : props.children

  if (ref && isValidElement(finalChildren)) {
    finalChildren = cloneElement(finalChildren, { ref } as any)
  }

  const { shallow, forceClassName } = props
  let children = finalChildren

  if (!isProd && process.env.NODE_ENV === 'development' && props.debug === 'visualize') {
    children = (
      <ThemeDebug themeState={themeState} themeProps={props}>
        {children}
      </ThemeDebug>
    )
  }

  // each children of these children wont get the theme
  if (shallow && themeState.parentId && !passThrough) {
    children = <Theme name={themeState.name}>{children}</Theme>
  }

  children = (
    <ThemeStateContext.Provider value={getThemeProviderScope(themeState)!}>
      {children}
    </ThemeStateContext.Provider>
  )

  if (!isProd && process.env.NODE_ENV === 'development' && props.debug && !passThrough) {
    console.warn('getThemedChildren', { forceClassName, themeState })
  }

  return isWeb && forceClassName !== false
    ? getThemedChildren(children, themeState, props, isRoot)
    : children
})

Theme['avoidForwardRef'] = true

export function themeClassName(state: ThemeState, isRoot = false, forceScheme = false) {
  const { name, scheme, schemeAuthored } = state
  const classes = getThemeClassNames(name, isRoot, schemeAuthored)
  return (state.isInverse || forceScheme) && schemeAuthored && scheme && scheme !== name
    ? `${classes} t_${scheme}`
    : classes
}

// Opaque hosts and explicit Theme boundaries need a CSS scope of their own.
export function getThemedChildren(
  children: React.ReactNode,
  state: ThemeState,
  props: ThemeComponentPropsOnly,
  isRoot = false
) {
  const active = !props.passThrough && !props.disable
  const classes =
    active && (state.isNew || props.forceClassName)
      ? themeClassName(state, isRoot, props.forceClassName)
      : ''
  const inline = active && props._themeUpdate?.className
  const color = active && state.isNew ? variableToString(state.theme?.color) : undefined
  return (
    <span
      className={`${classes} is_Theme${inline ? ` ${inline}` : ''}`}
      style={{
        display: 'contents',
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
