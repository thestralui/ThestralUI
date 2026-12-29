'use client'

import { createRefComponent, type RefComponent } from '../../runtime/refs'
import { isServer, isWeb, useIsomorphicLayoutEffect } from '../../runtime/environment'
import React from 'react'
import { useThemeConfig } from '../ThemeConfigContext'
import { updateRules } from '../../runtime/ports/styleOutput'
import { retainOverride } from '../../runtime/ports/themeStyles'
import { createThemeUpdateState } from './inlineTheme'
import { getInlineValuesFromProps, getVariablesCSSRules } from './variables'
import type { ReservedThemePropName, ThemeKeys, VariableValIn } from '../types/types'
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

export { createThemeUpdateState }

export const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps> = createRefComponent(
  function ThemeUpdate(props: ThemeUpdateProps, ref) {
    'use no memo'

    const config = useThemeConfig()
    const values = getInlineValuesFromProps(props, config)
    const css =
      process.env.THESTRALUI_TARGET === 'native' || !values
        ? null
        : getVariablesCSSRules(values, config)
    if (css && isServer) updateRules(css.identifier, css.rules)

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
