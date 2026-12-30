import { applyMaskStateless } from './applyMask'
import type { CreateMask } from './createThemeTypes'
import type { ThemeInfo } from './themeInfo'

export const combineMasks = (...masks: CreateMask[]): CreateMask => {
  const mask: CreateMask = {
    name: 'combine-mask',
    mask: (template, opts) => {
      let current: ThemeInfo | undefined = opts.palette
        ? { palette: opts.palette, definition: template, cache: new Map() }
        : undefined
      let theme: any
      for (const mask of masks) {
        if (!current) {
          throw new Error(
            `Nothing returned from mask: ${current}, for template: ${template} and mask: ${mask.toString()}, given opts ${JSON.stringify(
              opts,
              null,
              2
            )}`
          )
        }
        const next = applyMaskStateless(current, mask, opts)
        current = next
        theme = next.theme
      }
      return theme
    },
  }
  return mask
}
