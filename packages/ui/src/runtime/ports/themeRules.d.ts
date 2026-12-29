import type { Variable } from '../../../../core/src/style/config/schema'
import type { ContrastThemes } from '../../../../core/src/theme/inheritance'

type Theme = Record<string, Variable>

export function shouldBuildThemeCSS(): boolean
export function themeRules(
  props: {
    config: {
      highContrastThemes?: ContrastThemes
      settings?: { addThemeClassName?: boolean | string }
      themes?: Record<string, Record<string, unknown>>
      variables?: Record<string, unknown>
    }
    themeName: string
    theme: Theme
    names: string[]
    hasDarkLight?: boolean
    useMutatedVariables?: boolean
    sharedKeys?: Set<string>
    defaultName?: string
  },
  simpleHash: (name: string, size: number) => string,
  getAuthoredThemeScheme: (theme: Theme) => string | undefined,
  themeSchemeSelectorPrefix: string,
  variableToString: (value: unknown) => string,
  shouldAddPrefersColorThemes: boolean | undefined,
  selectionStyles?: (theme: Record<string, string>) => object | null | undefined
): string[]
