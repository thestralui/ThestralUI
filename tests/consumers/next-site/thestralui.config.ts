import { defaultConfig } from '@thestralui/config/v6'
import { animations } from '@thestralui/config/animations-css'
import { createThestralUI } from 'thestralui'

const tamaConf = createThestralUI({
  ...defaultConfig,
  animations,
  media: {
    ...defaultConfig.media,
    // for site responsive demo
    tiny: { maxWidth: 500 },
    gtTiny: { minWidth: 500 + 1 },
    small: { maxWidth: 620 },
    gtSmall: { minWidth: 620 + 1 },
    medium: { maxWidth: 780 },
    gtMedium: { minWidth: 780 + 1 },
    large: { maxWidth: 900 },
    gtLarge: { minWidth: 900 + 1 },
  },
})

export type Conf = typeof tamaConf

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}

  interface TypeOverride {
    groupNames(): 'card' | 'takeoutBody'
  }
}

export default tamaConf
