'use client'

import { createRefComponent, type RefComponent } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import React from 'react'
import { useThemeConfig } from '../contexts/ThemeConfigContext'
import { updateRules } from '../helpers/insertStyleRule'
import { retainOverride } from '../helpers/themeStyles'
import { createThemeUpdateState } from '../helpers/inlineTheme'
import { getInlineValuesFromProps, getVariablesCSSRules } from '../helpers/variables'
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
