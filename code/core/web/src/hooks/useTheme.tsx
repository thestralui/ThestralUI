'use client'

import { useRef, type MutableRefObject } from 'react'
import { isOptimizedForFirstRender } from './isOptimizedForFirstRender'
import type { ThemeParsed, ThemeState, UseThemeWithStateProps } from '../types'
import { getThemeProxied, type ThemeProxied } from './getThemeProxied'
import { useThemeState } from './useThemeState'

const isProd = process.env.NODE_ENV === 'production'

const EMPTY = {}

type KeysBag = {
  keys: MutableRefObject<Set<string> | null>
  schemeKeys: MutableRefObject<Set<string> | null>
  optimizeForFirstRender: boolean
}

export const useTheme = () => {
  'use no memo'

  const [theme] = useThemeWithState(EMPTY)
  const res = theme
  return res as ThemeProxied
}

export type ThemeWithState = [ThemeParsed, ThemeState]

/**
 * Adds the public theme value wrapper and tracks update keys in updates mode.
 */
export const useThemeWithState = (
  props: UseThemeWithStateProps,
  isRoot = false,
  // Explicit Theme boundaries cascade in a layout effect. Styled hosts use
  // their existing subscription effect only when their named scope changes.
  forThemeView = false
): ThemeWithState => {
  'use no memo'

  // single useRef holding both keys + schemeKeys; saves one hook slot per
  // component vs separate useRef calls. these still look like MutableRefObject
  // to getThemeProxied which only reads/writes `.current`.
  const bag = useRef<KeysBag | null>(null)
  if (!bag.current) {
    bag.current = {
      keys: { current: null },
      schemeKeys: { current: null },
      optimizeForFirstRender: isOptimizedForFirstRender(),
    }
  }
  const { keys, schemeKeys, optimizeForFirstRender } = bag.current
  const themeState = useRawThemeState(
    props,
    isRoot,
    keys,
    schemeKeys,
    forThemeView,
    optimizeForFirstRender
  )

  const themeProxied = props.passThrough
    ? {}
    : getThemeProxied(props, themeState, keys, schemeKeys, optimizeForFirstRender)

  return [themeProxied, themeState]
}

const untrackedKeys = { current: null }

/** Subscribe to the scope without constructing token getters for a raw palette consumer. */
export function useRawThemeState(
  props: UseThemeWithStateProps,
  isRoot = false,
  keys: MutableRefObject<Set<string> | null> = untrackedKeys,
  schemeKeys?: MutableRefObject<Set<string> | null>,
  forThemeView = false,
  optimizeForFirstRender = false
): ThemeState {
  const themeState = useThemeState(
    props,
    isRoot,
    keys,
    schemeKeys,
    forThemeView,
    optimizeForFirstRender
  )
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (!props.passThrough && !themeState?.theme) {
      if (process.env.THESTRALUI_DISABLE_NO_THEME_WARNING !== '1') {
        // stringify only the theme name, not all props - props can carry
        // circular React refs (e.g. a context Provider) that would make
        // JSON.stringify throw and turn this dev warning into a hard crash.
        console.error(
          `[thestralui] No theme found, this could be due to an invalid theme name (given theme name ${JSON.stringify(
            props.name
          )}).\n\nIf this is intended and you are using ThestralUI without any themes, you can disable this warning by setting the environment variable THESTRALUI_DISABLE_NO_THEME_WARNING=1`
        )
      }
    }
  }

  return themeState
}
