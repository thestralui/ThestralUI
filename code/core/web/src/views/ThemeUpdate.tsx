'use client'

import { createRefComponent, type RefComponent } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import React from 'react'
import { useThemeConfig } from '../contexts/ThemeConfigContext'
import {
  styleNonce,
  wrapStyleRules,
  updateRules,
  registerLiveRules,
} from '../helpers/insertStyleRule'
import type { ThemeUpdateState } from '../helpers/themeUpdateState'
import {
  getInlineValuesFromProps,
  getInlineValuesKey,
  getMergedInlineTheme,
  getVariablesCSSRules,
  type InlineValues,
} from '../helpers/variables'
import type { ReservedThemePropName, ThemeKeys, VariableValIn } from '../types'
import { Theme } from './Theme'

type ThemeUpdateValues = string extends ThemeKeys
  ? {}
  : {
      [Key in Exclude<ThemeKeys, ReservedThemePropName>]?: VariableValIn
    }

export type ThemeUpdateProps = ThemeUpdateValues & { children?: React.ReactNode }

const useInsertEffectCompat = isWeb
  ? React.useInsertionEffect || useIsomorphicLayoutEffect
  : () => {}

const updateStates = new WeakMap<InlineValues, ThemeUpdateState>()

export function createThemeUpdateState(
  values: InlineValues,
  className?: string
): ThemeUpdateState {
  const cached = updateStates.get(values)
  if (cached && cached.className === className) return cached
  const state: ThemeUpdateState = {
    key: getInlineValuesKey(values),
    className,
    values,
    getTheme(parentTheme, themeName, config) {
      return getMergedInlineTheme(parentTheme, values, themeName, config) as any
    },
  }
  updateStates.set(values, state)
  return state
}

// A live palette edit can generate a new rule every frame. Scope its CSS to
// the lifetime of the mounted consumers instead of the permanent atomic cache.
const mounted = new Map<
  string,
  { style: HTMLStyleElement; users: number; release: () => void }
>()
function retainOverride({ identifier, rules }: { identifier: string; rules: string[] }) {
  if (typeof document === 'undefined') return
  let entry = mounted.get(identifier)
  if (!entry) {
    const style = document.createElement('style')
    if (styleNonce) style.nonce = styleNonce
    style.textContent = wrapStyleRules(rules.join('\n'))
    document.head.appendChild(style)
    entry = { style, users: 0, release: registerLiveRules(identifier, rules) }
    mounted.set(identifier, entry)
  }
  entry.users++
  return () => {
    if (--entry.users) return
    entry.release()
    entry.style.remove()
    mounted.delete(identifier)
  }
}

export const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps> = createRefComponent(
  function ThemeUpdate(props: ThemeUpdateProps, ref) {
    'use no memo'

    const config = useThemeConfig()
    const values = getInlineValuesFromProps(props, config)
    const css =
      process.env.THESTRALUI_TARGET === 'native' || !values
        ? null
        : getVariablesCSSRules(values, config)
    if (css && typeof document === 'undefined') updateRules(css.identifier, css.rules)

    useInsertEffectCompat(() => {
      if (css) return retainOverride(css)
    }, [css])

    return (
      <Theme
        ref={ref}
        _themeUpdate={
          values ? createThemeUpdateState(values, css?.identifier) : undefined
        }
      >
        {props.children}
      </Theme>
    )
  }
)
