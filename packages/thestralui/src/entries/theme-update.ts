import type { RefComponent } from '@thestralui/ui/runtime/refs/index'
import type { ReservedThemePropName, VariableValIn } from './styling'
import { ThemeUpdate as ThemeUpdateImplementation } from '../setup/theme-update'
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
