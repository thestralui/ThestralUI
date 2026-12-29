import type { RefComponent } from '@thestralui/compose-refs'
import type { ReservedThemePropName, VariableValIn } from '@thestralui/core'
import { ThemeUpdate as ThemeUpdateImplementation } from '@thestralui/core/theme-update'
import type { ReactNode } from 'react'
import type { ThemeKeys } from '.'

type ThemeUpdateValues = string extends ThemeKeys
  ? {}
  : {
      [Key in Exclude<ThemeKeys, ReservedThemePropName>]?: VariableValIn
    }

export type ThemeUpdateProps = ThemeUpdateValues & { children?: ReactNode }

export const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps> =
  ThemeUpdateImplementation
